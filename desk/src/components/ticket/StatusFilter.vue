<template>
  <div class="flex flex-col gap-4 p-4 bg-white border rounded-lg shadow-sm">
    <div class="flex items-center gap-2">
      <FilterIcon class="h-5 w-5 text-gray-500" />
      <h3 class="text-lg font-semibold text-gray-900">Filter by Status</h3>
    </div>
    
    <!-- Status Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <div 
        v-for="status in statusCounts" 
        :key="status.value"
        class="p-3 border rounded-lg cursor-pointer transition-all hover:shadow-md"
        :class="[
          selectedStatus === status.value 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-200 hover:border-gray-300'
        ]"
        @click="selectStatus(status.value)"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <div 
              class="w-3 h-3 rounded-full"
              :class="getStatusColorClass(status.value)"
            ></div>
            <span class="font-medium text-gray-900">{{ status.label }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-2xl font-bold">
              {{ status.count }}
            </span>
            <span class="text-sm text-gray-500">tickets</span>
          </div>
        </div>
        
        <!-- Progress bar for visual representation -->
        <div class="mt-2 w-full bg-gray-200 rounded-full h-2">
          <div 
            class="h-2 rounded-full transition-all duration-300"
            :class="getStatusColorClass(status.value, true)"
            :style="{ width: `${getPercentage(status.count)}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- Clear Filter -->
    <div v-if="selectedStatus" class="flex justify-center">
      <Button 
        label="Clear Filter" 
        variant="ghost"
        @click="clearFilter"
      />
    </div>

    <!-- Quick Actions -->
    <div class="border-t pt-4">
      <h4 class="font-medium text-gray-900 mb-3">Quick Actions</h4>
      <div class="flex flex-wrap gap-2">
        <Button 
          v-for="action in quickActions" 
          :key="action.label"
          :label="action.label"
          :theme="action.theme"
          variant="outline"
          size="sm"
          @click="action.onClick"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { createResource, Button, call } from "frappe-ui";
import { FilterIcon } from "@/components/icons";
import { useTicketStatusStore } from "@/stores/ticketStatus";

const ticketStatusStore = useTicketStatusStore();
const selectedStatus = ref("");
const currentUser = ref("");

// Get current user
onMounted(async () => {
  try {
    const user = await call("frappe.client.get_value", {
      doctype: "User",
      filters: { name: "me" },
      fieldname: "name",
    });
    currentUser.value = user.name;
  } catch (error) {
    console.error("Error getting current user:", error);
  }
});

// Props
const props = defineProps({
  onStatusChange: {
    type: Function,
    required: true,
  },
});

// Status counts resource
const statusCountsResource = createResource({
  url: "helpdesk.api.doc.get_status_counts",
  auto: true,
});

// Compute status counts with labels
const statusCounts = computed(() => {
  if (!statusCountsResource.data) return [];
  
  return ticketStatusStore.options.map(status => ({
    label: status,
    value: status,
    count: statusCountsResource.data[status] || 0,
  }));
});

// Select status
function selectStatus(status: string) {
  if (selectedStatus.value === status) {
    selectedStatus.value = "";
  } else {
    selectedStatus.value = status;
  }
  // Don't call onStatusChange here - let the watch function handle it
}

// Clear filter
function clearFilter() {
  selectedStatus.value = "";
  // Don't call onStatusChange here - let the watch function handle it
}

// Get status color class
function getStatusColorClass(status: string, isBg = false) {
  const colorMap = {
    Open: isBg ? "bg-red-500" : "bg-red-500",
    Replied: isBg ? "bg-blue-500" : "bg-blue-500",
    Resolved: isBg ? "bg-green-500" : "bg-green-500",
    Closed: isBg ? "bg-gray-500" : "bg-gray-500",
    "Engineer Alligned": isBg ? "bg-orange-500" : "bg-orange-500",
    "Spare Requested": isBg ? "bg-purple-500" : "bg-purple-500",
  };
  return colorMap[status] || "bg-gray-500";
}

// Get percentage for progress bar
function getPercentage(count: number) {
  const total = statusCounts.value.reduce((sum, status) => sum + status.count, 0);
  return total > 0 ? (count / total) * 100 : 0;
}

// Quick actions
const quickActions = computed(() => [
  {
    label: "All Active",
    theme: "blue",
    onClick: () => {
      selectedStatus.value = "active";
      // Don't call onStatusChange here - let the watch function handle it
    },
  },
  {
    label: "All Closed",
    theme: "gray",
    onClick: () => {
      selectedStatus.value = "closed";
      // Don't call onStatusChange here - let the watch function handle it
    },
  },
  {
    label: "My Tickets",
    theme: "green",
    onClick: () => {
      selectedStatus.value = "my_tickets";
      // Don't call onStatusChange here - let the watch function handle it
    },
  },
]);

// Watch for status changes and update counts
watch(selectedStatus, (newStatus) => {
  let filters = [];
  
  if (newStatus === "active") {
    // Filter for active statuses
    filters = [["status", "in", ticketStatusStore.stateActive]];
  } else if (newStatus === "closed") {
    // Filter for closed statuses
    filters = [["status", "in", ticketStatusStore.stateInactive]];
  } else if (newStatus === "my_tickets") {
    // Filter for current user's tickets
    if (currentUser.value) {
      filters = [["_assign", "like", `%${currentUser.value}%`]];
    }
  } else if (newStatus) {
    // Filter for specific status
    filters = [["status", "=", newStatus]];
  }
  
  // Always send a valid JSON string
  const filtersJson = JSON.stringify(filters);
  console.log("StatusFilter: sending filters:", filters, "JSON:", filtersJson);
  props.onStatusChange(filtersJson);
});
</script> 