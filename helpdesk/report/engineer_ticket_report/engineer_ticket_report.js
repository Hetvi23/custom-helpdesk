frappe.query_reports["Engineer Ticket Report"] = {
	"filters": [
		{
			"fieldname": "start_date",
			"label": __("Start Date"),
			"fieldtype": "Date",
			"default": frappe.datetime.month_start(),
			"reqd": 1
		},
		{
			"fieldname": "end_date",
			"label": __("End Date"),
			"fieldtype": "Date",
			"default": frappe.datetime.month_end(),
			"reqd": 1
		},
		{
			"fieldname": "status",
			"label": __("Status"),
			"fieldtype": "Select",
			"options": "Open\nReplied\nResolved\nClosed\nEngineer Alligned\nSpare Requested\nHold\nReopen",
			"default": ""
		},
		{
			"fieldname": "priority",
			"label": __("Priority"),
			"fieldtype": "Link",
			"options": "HD Ticket Priority",
			"default": ""
		},
		{
			"fieldname": "agent_group",
			"label": __("Agent Group"),
			"fieldtype": "Link",
			"options": "HD Team",
			"default": ""
		},
		{
			"fieldname": "customer",
			"label": __("Customer"),
			"fieldtype": "Link",
			"options": "HD Customer",
			"default": ""
		}
	]
}; 