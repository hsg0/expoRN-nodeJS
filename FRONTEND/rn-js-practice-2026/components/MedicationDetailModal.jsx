import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import colorTheme from "../extra/colorTheme";

const MedicationDetailModal = ({
  visible,
  medication,
  onClose,
  onAddToCart,
}) => {
  console.log("MedicationDetailModal rendered");
  console.log("Selected medication:", medication);

  if (!medication) {
    return null;
  }

  const ingredientsText =
    (medication.activeIngredients || []).join(", ") || "N/A";

  const strengthText =
    (medication.ingredientDetails || [])
      .map((ing) => `${ing.name} ${ing.strength} ${ing.unit}`)
      .join(", ") || "N/A";

  const routeText = (medication.routes || []).join(", ") || "N/A";
  const formText = (medication.dosageForms || []).join(", ") || "N/A";
  const scheduleText = (medication.schedules || []).join(", ") || "N/A";
  const therapeuticText =
    (medication.therapeuticClasses || []).join(", ") || "N/A";
  const atcText = (medication.atcCodes || []).join(", ") || "N/A";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Medication Details</Text>
            <Text style={styles.subtitle}>Educational database review</Text>
          </View>

          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.brandName}>
              {medication.brandName ||
                medication.descriptor ||
                "Unnamed medication"}
            </Text>

            <InfoBlock label="DIN" value={medication.din || "N/A"} />
            <InfoBlock label="Drug Code" value={medication.drugCode || "N/A"} />
            <InfoBlock label="Ingredients" value={ingredientsText} />
            <InfoBlock label="Strength" value={strengthText} />
            <InfoBlock label="Route" value={routeText} />
            <InfoBlock label="Form" value={formText} />
            <InfoBlock label="Schedule" value={scheduleText} />
            <InfoBlock label="Status" value={medication.status || "N/A"} />
            <InfoBlock label="Company" value={medication.companyName || "N/A"} />
            <InfoBlock label="Therapeutic Class" value={therapeuticText} />
            <InfoBlock label="ATC Code" value={atcText} />

            <Text style={styles.notice}>
              This is educational demo information from the medication database.
              This app does not diagnose, prescribe, recommend personal dosage,
              or fulfill medication orders. Prescription products require
              clinician/pharmacist review.
            </Text>

            <Pressable
              style={styles.cartButton}
              onPress={() => {
                console.log("Modal Add to Demo Cart pressed");
                onAddToCart(medication);
                onClose();
              }}
            >
              <Text style={styles.cartButtonText}>Add to Demo Cart</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const InfoBlock = ({ label, value }) => {
  return (
    <View style={styles.infoBlock}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
};

export default MedicationDetailModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTheme.background,
  },
  header: {
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomColor: "#2A2200",
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    color: colorTheme.primary,
    fontSize: 26,
    fontWeight: "800",
  },
  subtitle: {
    color: colorTheme.goldLight,
    fontSize: 13,
    marginTop: 4,
  },
  closeButton: {
    borderColor: colorTheme.primary,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  closeButtonText: {
    color: colorTheme.primary,
    fontWeight: "800",
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  card: {
    backgroundColor: colorTheme.surface,
    borderColor: "#3A2F00",
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
  },
  brandName: {
    color: colorTheme.primary,
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 18,
  },
  infoBlock: {
    marginBottom: 12,
  },
  label: {
    color: "#BFA34A",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 3,
  },
  value: {
    color: colorTheme.text,
    fontSize: 15,
    lineHeight: 21,
  },
  notice: {
    color: colorTheme.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 18,
    marginBottom: 18,
  },
  cartButton: {
    backgroundColor: colorTheme.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  cartButtonText: {
    color: colorTheme.black,
    fontWeight: "900",
    fontSize: 15,
  },
});
