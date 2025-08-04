<template>
  <div class="flex flex-col">
    <LayoutHeader>
      <template #left-header>
        <div class="text-lg font-medium text-gray-900">Engineer Ticket Report</div>
      </template>
      <template #right-header>
        <button
          class="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none"
          @click="exportReport"
        >
          <span class="mr-2">📊</span>
          Export
        </button>
      </template>
    </LayoutHeader>

    <!-- Custom Filters Section -->
    <div class="px-6 py-4 bg-gray-50 border-b">
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">From Date</label>
          <input v-model="filters.from_date" type="date" class="form-input w-full" @change="applyFilters" />
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">To Date</label>
          <input v-model="filters.to_date" type="date" class="form-input w-full" @change="applyFilters" />
        </div>
        <div v-if="!isEngineer">
          <label class="block text-xs font-medium text-gray-700 mb-1">Engineer</label>
          <select v-model="filters.engineer" class="form-select w-full" @change="applyFilters">
            <option v-for="option in engineerOptions.data" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Status</label>
          <select v-model="filters.status" class="form-select w-full" @change="applyFilters">
            <option v-for="option in statusOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- List View -->
    <ListViewBuilder
      ref="listViewRef"
      v-bind="options"
      @row-click="handleRowClick"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, h } from "vue";
import { useRouter } from "vue-router";
import dayjs from "dayjs";
import { LayoutHeader, ListViewBuilder } from "@/components";
import { useAuthStore } from "@/stores/auth";
import { useTicketStatusStore } from "@/stores/ticketStatus";
import { createResource } from "frappe-ui";

const router = useRouter();
const { isManager, isAgent, username } = useAuthStore();
const { textColorMap } = useTicketStatusStore();

const listViewRef = ref(null);

// Check if current user is an engineer (agent)
const isEngineer = computed(() => isAgent.value);

// Filters
const filters = reactive({
  from_date: dayjs().subtract(30, 'days').format('YYYY-MM-DD'),
  to_date: dayjs().format('YYYY-MM-DD'),
  engineer: '',
  status: '',
});

// Status options
const statusOptions = [
  { label: "All Statuses", value: "" },
  { label: "Open", value: "Open" },
  { label: "Replied", value: "Replied" },
  { label: "Resolved", value: "Resolved" },
  { label: "Closed", value: "Closed" },
];

// Engineer options - only show if user is manager
const engineerOptions = createResource({
  url: "helpdesk.api.doc.get_list_data",
  params: {
    doctype: "HD Agent",
    filters: { is_active: 1 },
    fields: ["user", "agent_name"],
    page_length: 1000,
  },
  transform: (data) => {
    return [
      { label: "All Engineers", value: "" },
      ...data.data.map(agent => ({
        label: agent.agent_name || agent.user,
        value: agent.user
      }))
    ];
  },
  auto: !isEngineer.value,
});

// Get default filters based on user role
const getDefaultFilters = () => {
  const baseFilters = {
    creation: ["between", [filters.from_date, filters.to_date]],
  };

  // If user is engineer, only show their tickets
  if (isEngineer.value) {
    baseFilters.agent = username.value;
  } else if (filters.engineer) {
    baseFilters.agent = filters.engineer;
  }

  if (filters.status) {
    baseFilters.status = filters.status;
  }

  return baseFilters;
};

// Apply filters
const applyFilters = () => {
  if (listViewRef.value) {
    listViewRef.value.setFilters(getDefaultFilters());
  }
};

// ListViewBuilder options
const options = computed(() => ({
  doctype: "HD Ticket",
  defaultFilters: getDefaultFilters(),
  fields: [
    "name",
    "subject",
    "customer",
    "contact",
    "creation",
    "resolution_date",
    "agent",
    "status"
  ],
  columnConfig: {
    name: {
      label: "Ticket ID",
      width: "120px",
    },
    subject: {
      label: "Subject",
      width: "200px",
    },
    customer_details: {
      label: "Customer Details",
      width: "180px",
      custom: ({ row }) => {
        const customer = row.customer || 'N/A';
        const contact = row.contact || 'N/A';
        return h("div", { class: "flex flex-col" }, [
          h("span", { class: "font-medium text-sm" }, customer),
          h("span", { class: "text-xs text-gray-500" }, contact),
        ]);
      },
    },
    creation: {
      label: "Start Date",
      width: "120px",
      custom: ({ item }) => {
        return h("span", { class: "text-sm" }, 
          dayjs(item.creation).format('DD/MM/YYYY')
        );
      },
    },
    resolution_date: {
      label: "End Date",
      width: "120px",
      custom: ({ item }) => {
        const date = item.resolution_date || item.modified;
        return h("span", { class: "text-sm" }, 
          date ? dayjs(date).format('DD/MM/YYYY') : 'Open'
        );
      },
    },
    agent: {
      label: "Engineer",
      width: "120px",
    },
    status: {
      label: "Status",
      width: "100px",
      custom: ({ row }) => {
        return h("span", {
          class: `px-2 py-1 text-xs rounded-full ${textColorMap[row.status] || 'bg-gray-100 text-gray-800'}`,
        }, row.status);
      },
    },
  },
  pageLength: 50,
  showFilters: false,
  showSearch: false,
  hideViewControls: true, // Prevents ListViewBuilder from making quick filters/sort API calls
}));

// Handle row click
const handleRowClick = (row) => {
  router.push(`/tickets/${row.name}`);
};

// Export functionality
const exportReport = () => {
  if (listViewRef.value) {
    listViewRef.value.exportData();
  }
};
</script> 