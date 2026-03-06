const STORAGE_KEY = "hr_dashboard_data_v1";

const refs = {
  totalEmployees: document.getElementById("totalEmployees"),
  presentToday: document.getElementById("presentToday"),
  absentToday: document.getElementById("absentToday"),
  pendingLeaves: document.getElementById("pendingLeaves"),
  approvedLeaveDays: document.getElementById("approvedLeaveDays"),
  employeeForm: document.getElementById("employeeForm"),
  employeeId: document.getElementById("employeeId"),
  empName: document.getElementById("empName"),
  empDepartment: document.getElementById("empDepartment"),
  empRole: document.getElementById("empRole"),
  empJoiningDate: document.getElementById("empJoiningDate"),
  empLeaveEntitlement: document.getElementById("empLeaveEntitlement"),
  employeeSubmitBtn: document.getElementById("employeeSubmitBtn"),
  employeeCancelBtn: document.getElementById("employeeCancelBtn"),
  employeeSearch: document.getElementById("employeeSearch"),
  employeeTableBody: document.getElementById("employeeTableBody"),
  attendanceDate: document.getElementById("attendanceDate"),
  markAllPresentBtn: document.getElementById("markAllPresentBtn"),
  saveAttendanceBtn: document.getElementById("saveAttendanceBtn"),
  attendanceTableBody: document.getElementById("attendanceTableBody"),
  sumPresent: document.getElementById("sumPresent"),
  sumAbsent: document.getElementById("sumAbsent"),
  sumWfh: document.getElementById("sumWfh"),
  sumHalfDay: document.getElementById("sumHalfDay"),
  sumOnLeave: document.getElementById("sumOnLeave"),
  leaveForm: document.getElementById("leaveForm"),
  leaveEmployee: document.getElementById("leaveEmployee"),
  leaveType: document.getElementById("leaveType"),
  leaveStartDate: document.getElementById("leaveStartDate"),
  leaveEndDate: document.getElementById("leaveEndDate"),
  leaveReason: document.getElementById("leaveReason"),
  leaveTableBody: document.getElementById("leaveTableBody"),
  leaveBalanceBody: document.getElementById("leaveBalanceBody"),
  attendanceStatusOptions: document.getElementById("attendanceStatusOptions"),
  exportBtn: document.getElementById("exportBtn"),
  resetBtn: document.getElementById("resetBtn"),
};

let state = loadState();

init();

function init() {
  const today = currentDate();
  refs.attendanceDate.value = today;
  refs.leaveStartDate.value = today;
  refs.leaveEndDate.value = today;

  bindEvents();
  renderAll();
}

function bindEvents() {
  refs.employeeForm.addEventListener("submit", handleEmployeeSubmit);
  refs.employeeCancelBtn.addEventListener("click", resetEmployeeForm);
  refs.employeeSearch.addEventListener("input", renderEmployees);
  refs.employeeTableBody.addEventListener("click", handleEmployeeActions);

  refs.attendanceDate.addEventListener("change", () => {
    renderAttendanceTable();
    renderAttendanceSummary();
  });
  refs.markAllPresentBtn.addEventListener("click", () => {
    refs.attendanceTableBody
      .querySelectorAll("select")
      .forEach((select) => (select.value = "Present"));
    renderAttendanceSummaryFromSelectors();
  });
  refs.saveAttendanceBtn.addEventListener("click", saveAttendanceForDate);
  refs.attendanceTableBody.addEventListener("change", (event) => {
    if (event.target.matches("select[data-employee-id]")) {
      renderAttendanceSummaryFromSelectors();
    }
  });

  refs.leaveForm.addEventListener("submit", handleLeaveSubmit);
  refs.leaveTableBody.addEventListener("click", handleLeaveActions);

  refs.exportBtn.addEventListener("click", exportData);
  refs.resetBtn.addEventListener("click", resetData);
}

function renderAll() {
  renderDashboard();
  renderEmployees();
  renderAttendanceTable();
  renderAttendanceSummary();
  renderLeaveEmployeeOptions();
  renderLeaveRequests();
  renderLeaveBalance();
}

function renderDashboard() {
  const today = currentDate();
  let present = 0;
  let absent = 0;

  state.employees.forEach((employee) => {
    const status = getAttendanceStatus(today, employee.id);
    if (status === "Absent") {
      absent += 1;
    } else {
      present += 1;
    }
  });

  refs.totalEmployees.textContent = String(state.employees.length);
  refs.presentToday.textContent = String(present);
  refs.absentToday.textContent = String(absent);
  refs.pendingLeaves.textContent = String(
    state.leaveRequests.filter((leave) => leave.status === "Pending").length,
  );
  refs.approvedLeaveDays.textContent = String(totalApprovedLeaveDays());
}

function handleEmployeeSubmit(event) {
  event.preventDefault();

  const id = refs.employeeId.value.trim();
  const employee = {
    id: id || uid("emp"),
    name: refs.empName.value.trim(),
    department: refs.empDepartment.value.trim(),
    role: refs.empRole.value.trim(),
    joiningDate: refs.empJoiningDate.value,
    leaveEntitlement: Number(refs.empLeaveEntitlement.value),
  };

  if (!employee.name || !employee.department || !employee.role || !employee.joiningDate) {
    alert("Please fill all employee fields.");
    return;
  }

  if (Number.isNaN(employee.leaveEntitlement) || employee.leaveEntitlement < 0) {
    alert("Leave entitlement must be zero or greater.");
    return;
  }

  if (id) {
    const idx = state.employees.findIndex((item) => item.id === id);
    if (idx >= 0) {
      state.employees[idx] = employee;
    }
  } else {
    state.employees.push(employee);
  }

  saveState();
  resetEmployeeForm();
  renderAll();
}

function handleEmployeeActions(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const employeeId = button.dataset.employeeId;
  const action = button.dataset.action;
  const employee = state.employees.find((item) => item.id === employeeId);

  if (!employee) {
    return;
  }

  if (action === "edit") {
    refs.employeeId.value = employee.id;
    refs.empName.value = employee.name;
    refs.empDepartment.value = employee.department;
    refs.empRole.value = employee.role;
    refs.empJoiningDate.value = employee.joiningDate;
    refs.empLeaveEntitlement.value = String(employee.leaveEntitlement);
    refs.employeeSubmitBtn.textContent = "Update Employee";
    return;
  }

  if (action === "delete") {
    const confirmed = confirm(`Delete employee "${employee.name}" and related records?`);
    if (!confirmed) {
      return;
    }

    state.employees = state.employees.filter((item) => item.id !== employeeId);
    state.attendanceRecords = state.attendanceRecords.filter(
      (item) => item.employeeId !== employeeId,
    );
    state.leaveRequests = state.leaveRequests.filter((item) => item.employeeId !== employeeId);
    saveState();
    resetEmployeeForm();
    renderAll();
  }
}

function resetEmployeeForm() {
  refs.employeeForm.reset();
  refs.employeeId.value = "";
  refs.empLeaveEntitlement.value = "24";
  refs.employeeSubmitBtn.textContent = "Add Employee";
}

function renderEmployees() {
  const query = refs.employeeSearch.value.trim().toLowerCase();
  const rows = state.employees.filter((employee) => {
    if (!query) {
      return true;
    }
    return (
      employee.name.toLowerCase().includes(query) ||
      employee.department.toLowerCase().includes(query) ||
      employee.role.toLowerCase().includes(query)
    );
  });

  if (rows.length === 0) {
    refs.employeeTableBody.innerHTML =
      '<tr><td colspan="6" class="muted">No employees found.</td></tr>';
    return;
  }

  refs.employeeTableBody.innerHTML = rows
    .map(
      (employee) => `
      <tr>
        <td>${escapeHtml(employee.name)}</td>
        <td>${escapeHtml(employee.department)}</td>
        <td>${escapeHtml(employee.role)}</td>
        <td>${formatDate(employee.joiningDate)}</td>
        <td>${employee.leaveEntitlement} days</td>
        <td>
          <button class="btn secondary small" data-action="edit" data-employee-id="${employee.id}">Edit</button>
          <button class="btn danger small" data-action="delete" data-employee-id="${employee.id}">Delete</button>
        </td>
      </tr>
    `,
    )
    .join("");
}

function renderAttendanceTable() {
  if (state.employees.length === 0) {
    refs.attendanceTableBody.innerHTML =
      '<tr><td colspan="3" class="muted">Add employees to start attendance tracking.</td></tr>';
    return;
  }

  const selectedDate = refs.attendanceDate.value || currentDate();
  refs.attendanceTableBody.innerHTML = state.employees
    .map((employee) => {
      const selectedStatus = getAttendanceStatus(selectedDate, employee.id);
      const options = Array.from(refs.attendanceStatusOptions.content.children)
        .map((option) => {
          const selected = option.value === selectedStatus ? "selected" : "";
          return `<option value="${option.value}" ${selected}>${option.textContent}</option>`;
        })
        .join("");
      return `
        <tr>
          <td>${escapeHtml(employee.name)}</td>
          <td>${escapeHtml(employee.department)}</td>
          <td>
            <select data-employee-id="${employee.id}">
              ${options}
            </select>
          </td>
        </tr>
      `;
    })
    .join("");
}

function saveAttendanceForDate() {
  const selectedDate = refs.attendanceDate.value || currentDate();
  const selectors = refs.attendanceTableBody.querySelectorAll("select[data-employee-id]");

  selectors.forEach((select) => {
    const employeeId = select.dataset.employeeId;
    upsertAttendance(selectedDate, employeeId, select.value);
  });

  saveState();
  renderDashboard();
  renderAttendanceSummaryFromSelectors();
}

function renderAttendanceSummary() {
  if (state.employees.length === 0) {
    setAttendanceSummary(0, 0, 0, 0, 0);
    return;
  }

  const date = refs.attendanceDate.value || currentDate();
  const totals = {
    Present: 0,
    Absent: 0,
    WFH: 0,
    "Half-day": 0,
    "On Leave": 0,
  };

  state.employees.forEach((employee) => {
    const status = getAttendanceStatus(date, employee.id);
    totals[status] += 1;
  });

  setAttendanceSummary(
    totals.Present,
    totals.Absent,
    totals.WFH,
    totals["Half-day"],
    totals["On Leave"],
  );
}

function renderAttendanceSummaryFromSelectors() {
  const totals = {
    Present: 0,
    Absent: 0,
    WFH: 0,
    "Half-day": 0,
    "On Leave": 0,
  };

  const selectors = refs.attendanceTableBody.querySelectorAll("select[data-employee-id]");
  if (selectors.length === 0) {
    setAttendanceSummary(0, 0, 0, 0, 0);
    return;
  }

  selectors.forEach((select) => {
    totals[select.value] += 1;
  });

  setAttendanceSummary(
    totals.Present,
    totals.Absent,
    totals.WFH,
    totals["Half-day"],
    totals["On Leave"],
  );
}

function setAttendanceSummary(present, absent, wfh, halfDay, onLeave) {
  refs.sumPresent.textContent = String(present);
  refs.sumAbsent.textContent = String(absent);
  refs.sumWfh.textContent = String(wfh);
  refs.sumHalfDay.textContent = String(halfDay);
  refs.sumOnLeave.textContent = String(onLeave);
}

function handleLeaveSubmit(event) {
  event.preventDefault();

  const employeeId = refs.leaveEmployee.value;
  const startDate = refs.leaveStartDate.value;
  const endDate = refs.leaveEndDate.value;
  const days = inclusiveDays(startDate, endDate);

  if (!employeeId || !startDate || !endDate) {
    alert("Please fill employee and leave dates.");
    return;
  }
  if (days <= 0) {
    alert("End date must be on or after start date.");
    return;
  }

  state.leaveRequests.push({
    id: uid("leave"),
    employeeId,
    type: refs.leaveType.value,
    startDate,
    endDate,
    days,
    reason: refs.leaveReason.value.trim(),
    status: "Pending",
    createdAt: new Date().toISOString(),
  });

  saveState();
  refs.leaveForm.reset();
  refs.leaveStartDate.value = currentDate();
  refs.leaveEndDate.value = currentDate();
  renderDashboard();
  renderLeaveRequests();
  renderLeaveBalance();
}

function handleLeaveActions(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const leaveId = button.dataset.leaveId;
  const action = button.dataset.action;
  const request = state.leaveRequests.find((item) => item.id === leaveId);
  if (!request) {
    return;
  }

  if (action === "approve") {
    request.status = "Approved";
    mapApprovedLeaveToAttendance(request);
  } else if (action === "reject") {
    request.status = "Rejected";
  } else if (action === "delete") {
    state.leaveRequests = state.leaveRequests.filter((item) => item.id !== leaveId);
  }

  saveState();
  renderDashboard();
  renderAttendanceTable();
  renderAttendanceSummary();
  renderLeaveRequests();
  renderLeaveBalance();
}

function renderLeaveEmployeeOptions() {
  if (state.employees.length === 0) {
    refs.leaveEmployee.innerHTML = '<option value="">No employees available</option>';
    return;
  }

  refs.leaveEmployee.innerHTML = state.employees
    .map((employee) => `<option value="${employee.id}">${escapeHtml(employee.name)}</option>`)
    .join("");
}

function renderLeaveRequests() {
  if (state.leaveRequests.length === 0) {
    refs.leaveTableBody.innerHTML =
      '<tr><td colspan="6" class="muted">No leave requests yet.</td></tr>';
    return;
  }

  const rows = [...state.leaveRequests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  refs.leaveTableBody.innerHTML = rows
    .map((request) => {
      const employee = state.employees.find((item) => item.id === request.employeeId);
      const employeeName = employee ? employee.name : "Unknown Employee";
      const statusClass = request.status.toLowerCase();
      const actionButtons =
        request.status === "Pending"
          ? `
              <button class="btn primary small" data-action="approve" data-leave-id="${request.id}">Approve</button>
              <button class="btn secondary small" data-action="reject" data-leave-id="${request.id}">Reject</button>
            `
          : "";

      return `
        <tr>
          <td>${escapeHtml(employeeName)}</td>
          <td>${request.type}</td>
          <td>${formatDate(request.startDate)} - ${formatDate(request.endDate)}</td>
          <td>${request.days}</td>
          <td><span class="status ${statusClass}">${request.status}</span></td>
          <td>
            ${actionButtons}
            <button class="btn danger small" data-action="delete" data-leave-id="${request.id}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderLeaveBalance() {
  if (state.employees.length === 0) {
    refs.leaveBalanceBody.innerHTML =
      '<tr><td colspan="4" class="muted">No employees available.</td></tr>';
    return;
  }

  refs.leaveBalanceBody.innerHTML = state.employees
    .map((employee) => {
      const used = approvedDaysForEmployee(employee.id);
      const remaining = Math.max(employee.leaveEntitlement - used, 0);
      return `
        <tr>
          <td>${escapeHtml(employee.name)}</td>
          <td>${employee.leaveEntitlement}</td>
          <td>${used}</td>
          <td>${remaining}</td>
        </tr>
      `;
    })
    .join("");
}

function mapApprovedLeaveToAttendance(leaveRequest) {
  const days = datesBetween(leaveRequest.startDate, leaveRequest.endDate);
  days.forEach((date) => upsertAttendance(date, leaveRequest.employeeId, "On Leave"));
}

function upsertAttendance(date, employeeId, status) {
  const index = state.attendanceRecords.findIndex(
    (record) => record.date === date && record.employeeId === employeeId,
  );
  if (index >= 0) {
    state.attendanceRecords[index].status = status;
  } else {
    state.attendanceRecords.push({ date, employeeId, status });
  }
}

function getAttendanceStatus(date, employeeId) {
  const record = state.attendanceRecords.find(
    (item) => item.date === date && item.employeeId === employeeId,
  );
  return record ? record.status : "Present";
}

function approvedDaysForEmployee(employeeId) {
  return state.leaveRequests
    .filter(
      (leave) =>
        leave.employeeId === employeeId && leave.status === "Approved" && leave.type !== "Unpaid",
    )
    .reduce((total, leave) => total + leave.days, 0);
}

function totalApprovedLeaveDays() {
  return state.leaveRequests
    .filter((leave) => leave.status === "Approved" && leave.type !== "Unpaid")
    .reduce((total, leave) => total + leave.days, 0);
}

function exportData() {
  const fileName = `hr-dashboard-export-${currentDate()}.json`;
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

function resetData() {
  const confirmed = confirm("This will remove current data and load demo data. Continue?");
  if (!confirmed) {
    return;
  }
  state = seedData();
  saveState();
  resetEmployeeForm();
  renderAll();
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seed = seedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed.employees || !parsed.attendanceRecords || !parsed.leaveRequests) {
      throw new Error("Invalid saved data");
    }
    return parsed;
  } catch (error) {
    const fallback = seedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seedData() {
  const d1 = uid("emp");
  const d2 = uid("emp");
  const d3 = uid("emp");
  const today = currentDate();
  return {
    employees: [
      {
        id: d1,
        name: "Aisha Rahman",
        department: "Engineering",
        role: "Frontend Developer",
        joiningDate: "2023-04-10",
        leaveEntitlement: 24,
      },
      {
        id: d2,
        name: "Daniel Kim",
        department: "Operations",
        role: "HR Executive",
        joiningDate: "2022-09-01",
        leaveEntitlement: 22,
      },
      {
        id: d3,
        name: "Priya Menon",
        department: "Finance",
        role: "Accountant",
        joiningDate: "2024-01-16",
        leaveEntitlement: 20,
      },
    ],
    attendanceRecords: [
      { date: today, employeeId: d1, status: "Present" },
      { date: today, employeeId: d2, status: "WFH" },
      { date: today, employeeId: d3, status: "Absent" },
    ],
    leaveRequests: [
      {
        id: uid("leave"),
        employeeId: d1,
        type: "Annual",
        startDate: "2026-02-12",
        endDate: "2026-02-14",
        days: 3,
        reason: "Family event",
        status: "Approved",
        createdAt: "2026-02-05T10:30:00.000Z",
      },
      {
        id: uid("leave"),
        employeeId: d3,
        type: "Sick",
        startDate: today,
        endDate: today,
        days: 1,
        reason: "Flu recovery",
        status: "Pending",
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function currentDate() {
  return new Date().toISOString().slice(0, 10);
}

function inclusiveDays(start, end) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) {
    return 0;
  }
  const diffInMs = endDate - startDate;
  return Math.floor(diffInMs / (24 * 60 * 60 * 1000)) + 1;
}

function datesBetween(start, end) {
  const result = [];
  const current = new Date(start);
  const final = new Date(end);

  while (current <= final) {
    result.push(current.toISOString().slice(0, 10));
    current.setDate(current.getDate() + 1);
  }

  return result;
}

function formatDate(date) {
  if (!date) {
    return "-";
  }
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return date;
  }
  return parsed.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
