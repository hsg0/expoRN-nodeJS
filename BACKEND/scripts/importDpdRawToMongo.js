import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { parse } from "csv-parse/sync";
import {
  connectToMongoDB,
  disconnectFromMongoDB,
} from "../config/mongoDB.js";

const DPD_FOLDER = path.join(process.cwd(), "data", "dpd", "allfiles");

const FILES_TO_IMPORT = [
  "drug.txt",
  "ingred.txt",
  "comp.txt",
  "form.txt",
  "route.txt",
  "schedule.txt",
  "status.txt",
  "ther.txt",
  "package.txt",
  "pharm.txt",
  "biosimilar.txt",
  "vet.txt",
];

const getCollectionName = (fileName) => {
  return `dpd_${fileName.replace(".txt", "")}`;
};

const convertRowToDocument = (row, fileName, rowIndex) => {
  const document = {
    sourceFile: fileName,
    rowNumber: rowIndex + 1,
    importedAt: new Date(),
  };

  row.forEach((value, index) => {
    document[`column_${index + 1}`] = value;
  });

  return document;
};

const importFile = async (rxAiDb, fileName) => {
  const filePath = path.join(DPD_FOLDER, fileName);
  const collectionName = getCollectionName(fileName);

  console.log("--------------------------------------------------");
  console.log(`Starting import for file: ${fileName}`);
  console.log(`MongoDB collection: ${collectionName}`);
  console.log(`File path: ${filePath}`);

  if (!fs.existsSync(filePath)) {
    console.log(`File not found, skipping: ${fileName}`);
    return;
  }

  const fileContent = fs.readFileSync(filePath, "utf8");

  const records = parse(fileContent, {
    columns: false,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true,
    quote: '"',
    delimiter: ",",
  });

  console.log(`Rows found: ${records.length}`);

  const documents = records.map((row, index) => {
    return convertRowToDocument(row, fileName, index);
  });

  const collection = rxAiDb.db.collection(collectionName);

  console.log(`Deleting old documents from ${collectionName}...`);
  await collection.deleteMany({});

  if (documents.length === 0) {
    console.log(`No documents to insert for ${fileName}`);
    return;
  }

  const batchSize = 1000;

  console.log(`Inserting ${documents.length} documents...`);

  for (let i = 0; i < documents.length; i += batchSize) {
    const batch = documents.slice(i, i + batchSize);

    await collection.insertMany(batch);

    console.log(
      `Inserted ${Math.min(i + batchSize, documents.length)} / ${
        documents.length
      }`
    );
  }

  console.log(`Finished importing ${fileName}`);
};

const main = async () => {
  try {
    console.log("Starting Health Canada DPD raw import...");

    await connectToMongoDB();

    const rxAiDb = mongoose.connection.useDb("rx_ai");

    console.log("Using database:", rxAiDb.name);

    for (const fileName of FILES_TO_IMPORT) {
      await importFile(rxAiDb, fileName);
    }

    const collections = await rxAiDb.db.listCollections().toArray();

    console.log("--------------------------------------------------");
    console.log("DPD import complete.");
    console.log(
      "Collections now in rx_ai:",
      collections.map((collection) => collection.name)
    );
  } catch (error) {
    console.error("DPD import failed:", error);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();
