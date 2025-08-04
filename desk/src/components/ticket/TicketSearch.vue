<template>
  <div class="flex flex-col gap-4 p-4 bg-white border rounded-lg shadow-sm">
    <div class="flex items-center gap-2">
      <SearchIcon class="h-5 w-5 text-gray-500" />
      <h3 class="text-lg font-semibold text-gray-900">Search Tickets</h3>
    </div>
    
    <!-- Search Input -->
    <div class="flex gap-2">
      <TextInput
        v-model="searchQuery"
        placeholder="Enter ticket number (e.g., 12345)"
        class="flex-1"
        @keyup.enter="searchTicket"
      />
      <Button 
        label="Search" 
        theme="blue" 
        variant="solid"
        :loading="searchResource.loading"
        @click="searchTicket"
      />
    </div>

    <!-- Search Results -->
    <div v-if="searchResults && searchResults.length > 0" class="space-y-3">
      <div 
        v-for="ticket in searchResults" 
        :key="ticket.name"
        class="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
        @click="viewTicket(ticket.name)"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <span class="font-semibold text-blue-600">#{{ ticket.name }}</span>
            <Badge 
              :label="ticket.status" 
              :theme="getStatusColor(ticket.status)"
              variant="outline"
            />
          </div>
          <span class="text-sm text-gray-500">{{ formatDate(ticket.modified) }}</span>
        </div>
        <div class="mt-2 text-sm text-gray-700">{{ ticket.subject }}</div>
      </div>
    </div>

    <!-- No Results -->
    <div v-else-if="searchAttempted && !searchResource.loading && searchResults && searchResults.length === 0" 
         class="text-center py-4 text-gray-500">
      No tickets found for "{{ searchQuery }}"
    </div>

    <!-- Ticket History Modal -->
    <Dialog v-model="showHistoryModal" :options="{ title: `Ticket #${selectedTicket?.name} History` }">
      <template #body-content>
        <div v-if="selectedTicket" class="space-y-4">
          <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <span class="font-semibold">#{{ selectedTicket.name }}</span>
            <Badge 
              :label="selectedTicket.status" 
              :theme="getStatusColor(selectedTicket.status)"
              variant="outline"
            />
            <span class="text-sm text-gray-500">{{ selectedTicket.subject }}</span>
          </div>
          
          <!-- Status Transition Timeline -->
          <div class="space-y-3">
            <h4 class="font-medium text-gray-900">Status Transitions</h4>
            <div class="space-y-2">
              <div 
                v-for="(transition, index) in statusTransitionTimeline" 
                :key="index"
                class="flex items-center gap-3 p-2 border-l-2 border-blue-200 bg-blue-50 rounded-r-lg"
              >
                <div class="flex items-center gap-2">
                  <Badge 
                    :label="transition.from" 
                    :theme="getStatusColor(transition.from)"
                    variant="outline"
                    class="text-xs"
                  />
                  <span class="h-4 w-4 text-gray-400">→</span>
                  <Badge 
                    :label="transition.to" 
                    :theme="getStatusColor(transition.to)"
                    variant="outline"
                    class="text-xs"
                  />
                </div>
                <div class="flex-1 text-xs text-gray-500">
                  by {{ transition.user }} • {{ formatDate(transition.date) }}
                </div>
              </div>
              <div v-if="statusTransitionTimeline.length === 0" 
                   class="text-sm text-gray-500 italic">
                No status transitions found
              </div>
            </div>
          </div>
        </div>
      </template>
      <template #actions>
        <Button 
          label="View Full Ticket" 
          theme="blue" 
          variant="solid"
          @click="viewFullTicket"
        />
        <Button 
          label="Close" 
          variant="ghost"
          @click="showHistoryModal = false"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRouter } from "vue-router";
import { createResource, TextInput, Button, Badge, Dialog, Avatar } from "frappe-ui";
import { SearchIcon } from "@/components/icons";
import { dayjs } from "@/dayjs";
import { useTicketStatusStore } from "@/stores/ticketStatus";

const router = useRouter();
const ticketStatusStore = useTicketStatusStore();

const searchQuery = ref("");
const showHistoryModal = ref(false);
const selectedTicket = ref(null);
const searchAttempted = ref(false);

// Search resource
const searchResource = createResource({
  url: "helpdesk.api.doc.get_list_data",
  params: {
    doctype: "HD Ticket",
    filters: {},
    page_length: 10,
  },
  auto: false,
  onSuccess: (data) => {
    console.log("Search response received:", data);
    console.log("Data structure:", typeof data, Array.isArray(data));
    if (data && typeof data === 'object') {
      console.log("Data keys:", Object.keys(data));
      if (data.data) {
        console.log("Data.data:", data.data);
        console.log("Data.data length:", data.data?.length);
      }
    }
  },
  onError: (error) => {
    console.error("Search error:", error);
  }
});

// Search function
function searchTicket() {
  if (!searchQuery.value || !searchQuery.value.trim()) {
    return;
  }
  searchAttempted.value = true;
  const value = searchQuery.value.trim();
  // Use Frappe OR filter syntax
  const filters = [
    ["or", ["name", "like", `%${value}%`], ["subject", "like", `%${value}%`]]
  ];
  console.log("Submitting search filters:", filters);
  searchResource.submit({
    doctype: "HD Ticket",
    filters: filters,
    page_length: 10,
  });
}

// View ticket details
function viewTicket(ticketId: string) {
  selectedTicket.value = searchResults.value.find(t => t.name === ticketId);
  if (selectedTicket.value) {
    loadTicketHistory(ticketId);
    showHistoryModal.value = true;
  }
}

// Computed property to extract search results from API response
const searchResults = computed(() => {
  if (!searchResource.data) return [];
  
  // Handle different response structures
  if (Array.isArray(searchResource.data)) {
    return searchResource.data;
  } else if (searchResource.data && typeof searchResource.data === 'object' && searchResource.data.data) {
    return searchResource.data.data;
  }
  
  return [];
});

// Load detailed ticket history
function loadTicketHistory(ticketId: string) {
  console.log("Loading ticket history for", ticketId);
  createResource({
    url: "helpdesk.helpdesk.doctype.hd_ticket.api.get_one",
    params: { name: ticketId },
    auto: true, // Ensure the request is triggered
    onSuccess: (data) => {
      console.log("Ticket history API response:", data);
      selectedTicket.value = { ...selectedTicket.value, ...data };
      // Print the new fields for debugging
      console.log("Status transitions:", data.status_transitions);
      console.log("Recent activities:", data.recent_activities);
    },
    onError: (error) => {
      console.error("Error loading ticket history:", error);
    }
  });
}

// View full ticket
function viewFullTicket() {
  if (selectedTicket.value) {
    router.push({
      name: "TicketAgent",
      params: { ticketId: selectedTicket.value.name },
    });
    showHistoryModal.value = false;
  }
}

// Get status color
function getStatusColor(status: string) {
  return ticketStatusStore.colorMap[status] || "gray";
}

// Format date
function formatDate(date: string) {
  return dayjs(date).format("MMM DD, YYYY HH:mm");
}

// Compute status transition timeline from status_transitions
const statusTransitionTimeline = computed(() => {
  if (!selectedTicket.value?.status_transitions) return [];
  
  const transitions = selectedTicket.value.status_transitions;
  const timeline = [];
  
  // Sort by creation date
  const sortedTransitions = [...transitions].sort((a, b) => 
    new Date(a.creation).getTime() - new Date(b.creation).getTime()
  );
  
  let prevStatus = "Created";
  sortedTransitions.forEach((transition) => {
    const action = transition.action;
    let toStatus = null;
    // Parse different action formats
    if (action.includes("set status to")) {
      const match = action.match(/set status to (.+)/);
      toStatus = match ? match[1].trim() : null;
    } else if (action.includes("changed status")) {
      const match = action.match(/changed status to (.+)/);
      toStatus = match ? match[1].trim() : null;
    }
    if (toStatus) {
      timeline.push({
        from: prevStatus,
        to: toStatus,
        date: transition.creation,
        user: transition.user?.name || transition.owner || "System",
        action: transition.action
      });
      prevStatus = toStatus;
    }
  });
  console.log("Status transition timeline:", timeline);
  return timeline;
});

watch(searchQuery, (newVal) => {
  if (!newVal || !newVal.trim()) {
    searchAttempted.value = false;
  }
});
</script> 