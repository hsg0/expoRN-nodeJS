import mongoose from "mongoose";
import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";

const cleanValue = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const uniqueCleanArray = (values) => {
  return [
    ...new Set(
      values
        .map((value) => cleanValue(value))
        .filter((value) => value.length > 0)
    ),
  ];
};

const getLatestStatus = (statusRows) => {
  if (!statusRows || statusRows.length === 0) {
    return {
      status: "",
      statusDate: "",
      statusHistory: [],
    };
  }

  const statusHistory = statusRows.map((row) => ({
    status: cleanValue(row.column_3),
    statusDate: cleanValue(row.column_4),
    statusFrench: cleanValue(row.column_5),
  }));

  const marketedStatus = statusHistory.find(
    (item) => item.status.toUpperCase() === "MARKETED"
  );

  const latest = marketedStatus || statusHistory[statusHistory.length - 1];

  return {
    status: latest.status,
    statusDate: latest.statusDate,
    statusHistory,
  };
};

const buildSearchableText = (product) => {
  return `
Canadian medication product.
Brand name: ${product.brandName}.
DIN: ${product.din}.
Drug code: ${product.drugCode}.
Drug type: ${product.drugType}.
Descriptor: ${product.descriptor}.
Active ingredients: ${product.activeIngredients.join(", ")}.
Ingredient strengths: ${product.ingredientDetails
    .map((item) => `${item.name} ${item.strength} ${item.unit}`.trim())
    .join(", ")}.
Company: ${product.companyName}.
Dosage forms: ${product.dosageForms.join(", ")}.
Routes: ${product.routes.join(", ")}.
Schedules: ${product.schedules.join(", ")}.
Status: ${product.status}.
Therapeutic classes: ${product.therapeuticClasses.join(", ")}.
ATC codes: ${product.atcCodes.join(", ")}.
`.replace(/\s+/g, " ").trim();
};

const groupByDrugCode = async (collection) => {
  const rows = await collection.find({}).toArray();

  const map = new Map();

  for (const row of rows) {
    const drugCode = cleanValue(row.column_1);

    if (!drugCode) continue;

    if (!map.has(drugCode)) {
      map.set(drugCode, []);
    }

    map.get(drugCode).push(row);
  }

  return map;
};

const main = async () => {
  try {
    console.log("Starting clean DPD product build...");

    await connectToMongoDB();

    const rxAiDb = mongoose.connection.useDb("rx_ai");

    console.log("Using database:", rxAiDb.name);

    const drugCollection = rxAiDb.db.collection("dpd_drug");
    const ingredCollection = rxAiDb.db.collection("dpd_ingred");
    const compCollection = rxAiDb.db.collection("dpd_comp");
    const formCollection = rxAiDb.db.collection("dpd_form");
    const routeCollection = rxAiDb.db.collection("dpd_route");
    const scheduleCollection = rxAiDb.db.collection("dpd_schedule");
    const statusCollection = rxAiDb.db.collection("dpd_status");
    const therCollection = rxAiDb.db.collection("dpd_ther");
    const productCollection = rxAiDb.db.collection("dpd_products");

    console.log("Loading raw collections into memory...");

    const [
      drugRows,
      ingredMap,
      compMap,
      formMap,
      routeMap,
      scheduleMap,
      statusMap,
      therMap,
    ] = await Promise.all([
      drugCollection.find({}).toArray(),
      groupByDrugCode(ingredCollection),
      groupByDrugCode(compCollection),
      groupByDrugCode(formCollection),
      groupByDrugCode(routeCollection),
      groupByDrugCode(scheduleCollection),
      groupByDrugCode(statusCollection),
      groupByDrugCode(therCollection),
    ]);

    console.log("Drug rows found:", drugRows.length);

    const products = [];

    for (const drug of drugRows) {
      const drugCode = cleanValue(drug.column_1);

      if (!drugCode) continue;

      const ingredientRows = ingredMap.get(drugCode) || [];
      const companyRows = compMap.get(drugCode) || [];
      const formRows = formMap.get(drugCode) || [];
      const routeRows = routeMap.get(drugCode) || [];
      const scheduleRows = scheduleMap.get(drugCode) || [];
      const statusRows = statusMap.get(drugCode) || [];
      const therRows = therMap.get(drugCode) || [];

      const ingredientDetails = ingredientRows.map((row) => ({
        name: cleanValue(row.column_3),
        strength: cleanValue(row.column_5),
        unit: cleanValue(row.column_6),
      }));

      const activeIngredients = uniqueCleanArray(
        ingredientDetails.map((item) => item.name)
      );

      const companyName =
        cleanValue(
          companyRows.find((row) => cleanValue(row.column_5) === "DIN_OWNER")
            ?.column_4
        ) || cleanValue(companyRows[0]?.column_4);

      const dosageForms = uniqueCleanArray(
        formRows.map((row) => row.column_3)
      );

      const routes = uniqueCleanArray(routeRows.map((row) => row.column_3));

      const schedules = uniqueCleanArray(
        scheduleRows.map((row) => row.column_2)
      );

      const therapeuticClasses = uniqueCleanArray(
        therRows.map((row) => row.column_3)
      );

      const atcCodes = uniqueCleanArray(therRows.map((row) => row.column_2));

      const latestStatus = getLatestStatus(statusRows);

      const product = {
        drugCode,
        din: cleanValue(drug.column_4),
        brandName: cleanValue(drug.column_5),
        descriptor: cleanValue(drug.column_6),
        pediatricFlag: cleanValue(drug.column_7),
        drugType: cleanValue(drug.column_3),
        drugTypeFrench: cleanValue(drug.column_12),
        lastUpdateDate: cleanValue(drug.column_10),

        activeIngredients,
        ingredientDetails,

        companyName,
        dosageForms,
        routes,
        schedules,

        status: latestStatus.status,
        statusDate: latestStatus.statusDate,
        statusHistory: latestStatus.statusHistory,

        therapeuticClasses,
        atcCodes,

        source: "Health Canada Drug Product Database",
        embedding: [],
        createdFromRawAt: new Date(),
      };

      product.searchableText = buildSearchableText(product);

      products.push(product);
    }

    console.log("Clean products built:", products.length);

    console.log("Deleting old dpd_products...");
    await productCollection.deleteMany({});

    const batchSize = 1000;

    console.log("Inserting clean products...");

    for (let i = 0; i < products.length; i += batchSize) {
      const batch = products.slice(i, i + batchSize);

      await productCollection.insertMany(batch);

      console.log(
        `Inserted ${Math.min(i + batchSize, products.length)} / ${
          products.length
        }`
      );
    }

    console.log("Creating normal indexes...");

    await productCollection.createIndex({ drugCode: 1 });
    await productCollection.createIndex({ din: 1 });
    await productCollection.createIndex({ brandName: 1 });
    await productCollection.createIndex({ activeIngredients: 1 });
    await productCollection.createIndex({ status: 1 });
    await productCollection.createIndex({ schedules: 1 });

    const sample = await productCollection.findOne({});

    console.log("Sample clean product:");
    console.dir(sample, {
      depth: null,
      colors: true,
    });

    console.log("Clean DPD product build complete.");
  } catch (error) {
    console.error("Clean DPD product build failed:", error);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();