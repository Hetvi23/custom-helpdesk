import { computed, ref } from "vue";
import { defineStore } from "pinia";

export const useTicketStatusStore = defineStore("ticketStatus", () => {
  const options = ref(["Open", "Replied", "Resolved", "Closed", "Engineer Alligned", "Spare Requested", "Hold", "Reopen"]);
  const dropdown = computed(() =>
    options.value.map((o) => ({
      label: o,
      value: o,
    }))
  );
  const colorMap = {
    Open: "red",
    Replied: "blue",
    Resolved: "green",
    Closed: "gray",
    "Engineer Alligned": "orange",
    "Spare Requested": "purple",
    "Hold": "yellow",
    "Reopen": "purple",
  };
  const textColorMap = {
    Open: "!text-red-600",
    Replied: "!text-blue-600",
    "Awaiting Response": "!text-blue-600",
    Resolved: "!text-green-700",
    Closed: "!text-gray-700",
    "Engineer Alligned": "!text-orange-600",
    "Spare Requested": "!text-purple-600",
    "Hold": "!text-black",
    "Reopen": "!text-white",
  };
  const stateActive = ["Open", "Replied", "Engineer Alligned", "Spare Requested", "Reopen"];
  const stateInactive = ["Resolved", "Closed", "Hold"];

  return {
    colorMap,
    dropdown,
    options,
    stateActive,
    stateInactive,
    textColorMap,
  };
});
