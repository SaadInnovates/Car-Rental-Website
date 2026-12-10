import { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, supportApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import { DEFAULT_CAR_IMAGE, fallbackImage, imageOr } from "../config";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Car,
  CalendarCheck,
  DollarSign,
  Shield,
  AlertCircle,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  BarChart3,
  LogOut,
  MessageSquare,
} from "lucide-react";
import "../styles/AdminDashboard.css";

import { palette } from "../lib/palette";
const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user: loggedInUser, logout } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState("dashboard");

  const [ticketStatus, setTicketStatus] = useState("open");

  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [ticketReply, setTicketReply] = useState("");
  const [bookingFilter, setBookingFilter] = useState("all");
  const [roleModal, setRoleModal] = useState({
    show: false,
    userId: "",
    currentRole: "",
  });

  const [showDropdown, setShowDropdown] = useState(false);

  const [deleteModal, setDeleteModal] = useState({
    show: false,
    type: "",
    id: "",
  });
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });

  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: "", type: "" }), 3000);
  };

  // Lists show the 100 most recent items; totals and revenue come from /admin/stats (all data).
  const LIST = { limit: 100 };
  const toBookingRow = (b) => ({ ...b, car_name: `${b.brand} ${b.model}`, user_name: b.renter_name, car_image: b.image_url });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [s, u, c, b] = await Promise.all([
        adminApi.stats(),
        adminApi.users(LIST),
        adminApi.cars(LIST),
        adminApi.bookings(LIST),
      ]);
      setStats(s);
      setUsers(u.data);
      setCars(c.data);
      setBookings(b.data.map(toBookingRow));
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const fetchTicketsByStatus = useCallback(async (status) => {
    try {
      setTicketStatus(status);
      const res = await adminApi.tickets({ status, limit: 100 });
      setTickets(res.data);
    } catch (error) {
      showNotification(error.message, "error");
    }
  }, []);

  useEffect(() => {
    fetchTicketsByStatus("open");
  }, [fetchTicketsByStatus]);

  const exportCSV = () => {
    // Quote every cell so commas/quotes in names can't break the file (or inject formulas).
    const cell = (v) => `"${String(v ?? "").replaceAll('"', '""').replace(/^([=+\-@])/, "'$1")}"`;
    const rows = [
      ["Metric", "Value"],
      ["Total Users", stats.users?.total],
      ["Total Cars", stats.cars?.total],
      ["Total Bookings", stats.bookings?.total],
      ["Total Revenue", revenue],
      [],
      ["Users"],
      ["ID", "Name", "Email", "Role"],
      ...users.map((u) => [u.id, u.name, u.email, u.role]),
      [],
      ["Bookings"],
      ["ID", "User", "Car", "Status", "Total"],
      ...bookings.map((b) => [b.id, b.user_name, b.car_name, b.status, b.total_price]),
    ];
    const csvContent = rows.map((r) => r.map(cell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csvContent], { type: "text/csv;charset=utf-8;" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `admin-stats-${Date.now()}.csv` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const cancelBooking = async (bookingId) => {
    if (!window.confirm(`Cancel booking #${bookingId}? The renter and host will see it as cancelled.`)) return;
    try {
      const updated = await adminApi.cancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: updated.status } : b)));
      showNotification("Booking cancelled", "success");
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  const changeUserRole = async (userId, newRole) => {
    try {
      await adminApi.setRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      showNotification(`User role updated to ${newRole}`, "success");
      setRoleModal({ show: false, userId: "", currentRole: "" });
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  const deleteUser = async (userId) => {
    try {
      await adminApi.deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      showNotification("User deleted successfully", "success");
      setDeleteModal({ show: false, type: "", id: "" });
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  const deleteCar = async (carId) => {
    try {
      await adminApi.deleteCar(carId);
      setCars((prev) => prev.filter((car) => car.id !== carId));
      showNotification("Car deleted successfully", "success");
      setDeleteModal({ show: false, type: "", id: "" });
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  const replyToTicket = async (ticketId) => {
    if (!ticketReply.trim()) {
      showNotification("Reply cannot be empty", "error");
      return;
    }
    try {
      await supportApi.reply(ticketId, ticketReply.trim());
      setTickets((prev) => prev.filter((t) => t.id !== ticketId || ticketStatus !== "open"));
      setTicketReply("");
      showNotification("Reply sent. The customer was emailed.", "success");
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  // Analytics Data
  const bookingStatusData = [
    {
      name: "Pending",
      value: bookings.filter((b) => b.status === "pending").length,
      color: palette.primary,
    },
    // {
    //   name: "Approved",
    //   value: bookings.filter((b) => b.status === "approved").length,
    //   color: palette.accentBright,
    // },
    {
      name: "Cancelled",
      value: bookings.filter((b) => b.status === "cancelled").length,
      color: palette.danger,
    },
    {
      name: "Completed",
      value: bookings.filter((b) => b.status === "completed").length,
      color: palette.accent,
    },
  ];


  const revenue = Number(stats.bookings?.revenue ?? 0);

  // Filtered Data
  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCars = cars.filter(
    (car) =>
      car.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      car.model.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredBookings = bookings.filter((booking) => {
    // Search filter for text fields
    const matchesSearch =
      booking.id.toString().includes(searchTerm.toLowerCase()) ||
      booking.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.car_name?.toLowerCase().includes(searchTerm.toLowerCase());

    // Search filter for dates
    const matchesDate =
      searchTerm === "" || // If search is empty, show all
      (booking.start_date &&
        new Date(booking.start_date)
          .toLocaleDateString()
          .toLowerCase()
          .includes(searchTerm.toLowerCase())) ||
      (booking.end_date &&
        new Date(booking.end_date)
          .toLocaleDateString()
          .toLowerCase()
          .includes(searchTerm.toLowerCase())) ||
      (booking.created_at &&
        new Date(booking.created_at)
          .toLocaleDateString()
          .toLowerCase()
          .includes(searchTerm.toLowerCase()));

    // Status filter
    const matchesStatus =
      bookingFilter === "all" || booking.status === bookingFilter;

    return (matchesSearch || matchesDate) && matchesStatus;
  });

  const safeTickets = Array.isArray(tickets) ? tickets : [];
  const filteredTickets = safeTickets.filter(
    (ticket) =>
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const userRoleDistribution = [
    {
      name: "Users",
      value: users.filter((u) => u.role === "user").length,
      color: palette.accent,
    },
    {
      name: "Hosts",
      value: users.filter((u) => u.role === "host").length,
      color: palette.inverseAlt,
    },
    {
      name: "Admins",
      value: users.filter((u) => u.role === "admin").length,
      color: palette.primary,
    },
  ];

  // Animation variants
  const fadeIn = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };


  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Notification Toast */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`notification ${notification.type}`}
          >
            {notification.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        className="sidebar"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="sidebar-header">
          <Shield size={32} className="admin-icon" />
          <h2>Admin Panel</h2>
        </div>

        <nav className="sidebar-nav">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`nav-btn ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <BarChart3 size={20} />
            Dashboard
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`nav-btn ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <Users size={20} />
            Users ({users.length})
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`nav-btn ${activeTab === "cars" ? "active" : ""}`}
            onClick={() => setActiveTab("cars")}
          >
            <Car size={20} />
            Cars ({cars.length})
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`nav-btn ${activeTab === "bookings" ? "active" : ""}`}
            onClick={() => setActiveTab("bookings")}
          >
            <CalendarCheck size={20} />
            Bookings ({bookings.length})
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`nav-btn ${activeTab === "tickets" ? "active" : ""}`}
            onClick={() => setActiveTab("tickets")}
          >
            <AlertCircle size={20} />
            Tickets ({tickets.length})
          </motion.button>
        </nav>

        <div className="sidebar-footer">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="logout-btn"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            <LogOut size={20} />
            Logout
          </motion.button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Header */}
        <motion.header
          className="admin-header"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div>
            <h1>Admin Dashboard</h1>
            <p>Platform analytics & monitoring</p>
          </div>

          <div className="search-bar">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </motion.header>

        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <motion.div
            key="dashboard"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            transition={{ duration: 0.5 }}
          >
            {/* Stats Grid */}
            <div className="stats-grid">
              <motion.div
                whileHover={{ scale: 1.05, rotate: 1 }}
                className="stat-card blue"
              >
                <div className="stat-icon">
                  <Users size={24} />
                </div>
                <span>Total Users</span>
                <h2>{stats.users?.total ?? users.length}</h2>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.05, rotate: -1 }}
                className="stat-card cyan"
              >
                <div className="stat-icon">
                  <Car size={24} />
                </div>
                <span>Total Cars</span>
                <h2>{stats.cars?.total ?? cars.length}</h2>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.05, rotate: 1 }}
                className="stat-card green"
              >
                <div className="stat-icon">
                  <CalendarCheck size={24} />
                </div>
                <span>Total Bookings</span>
                <h2>{stats.bookings?.total ?? bookings.length}</h2>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.05, rotate: -1 }}
                className="stat-card orange"
              >
                <div className="stat-icon">
                  <DollarSign size={24} />
                </div>
                <span>Total Revenue</span>
                <h2>${revenue.toLocaleString()}</h2>
              </motion.div>
            </div>

            {/* Charts Grid */}
            <div className="charts-grid">
              <motion.div
                className="chart-box"
                whileHover={{ y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <h3>Booking Status Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={bookingStatusData}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value">
                      {bookingStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>

              <motion.div
                className="chart-box"
                whileHover={{ y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <h3>User Role Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={userRoleDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={100}
                      fill={palette.primary}
                      dataKey="value"
                    >
                      {userRoleDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </motion.div>
            </div>

            {/* Recent Activity Grid */}
            <div className="activity-grid">
              <motion.div
                className="activity-card"
                whileHover={{ scale: 1.02 }}
              >
                <div className="activity-header">
                  <h3>Recent Users</h3>
                </div>
                {users.slice(0, 5).map((user) => (
                  <motion.div
                    key={user.id}
                    className="activity-row"
                    whileHover={{ x: 5 }}
                  >
                    <div className="avatar">
                      {user.profile_image ? (
                        <img
                          src={user.profile_image}
                          alt={user.name}
                        />
                      ) : (
                        <div className="avatar-fallback">
                          {user.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="activity-info">
                      <strong>{user.name}</strong>
                      <span>{user.email}</span>
                      <div className={`role-badge ${user.role}`}>
                        {user.role}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div
                className="activity-card"
                whileHover={{ scale: 1.02 }}
              >
                <div className="activity-header">
                  <h3>Recent Tickets</h3>
                  <div className="ticket-filters">
                    <button
                      className="filter-icon-btn"
                      onClick={() => setShowDropdown((prev) => !prev)}
                    >
                      <Filter />
                    </button>

                    {showDropdown && (
                      <div className="filter-dropdown">
                        <button
                          className={ticketStatus === "open" ? "active" : ""}
                          onClick={() => {
                            fetchTicketsByStatus("open");
                            setShowDropdown(false);
                          }}
                        >
                          Open
                        </button>

                        <button
                          className={ticketStatus === "closed" ? "active" : ""}
                          onClick={() => {
                            fetchTicketsByStatus("closed");
                            setShowDropdown(false);
                          }}
                        >
                          Closed
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {safeTickets.map((ticket) => (
                  <motion.div
                    key={ticket.id}
                    className="activity-row"
                    whileHover={{ x: 5 }}
                  >
                    <div className="ticket-icon">
                      <AlertCircle size={20} />
                    </div>
                    <div className="activity-info">
                      <strong>{ticket.subject}</strong>
                      <span>{ticket.message.substring(0, 50)}...</span>
                      <div className={`ticket-status ${ticket.status}`}>
                        {ticket.status.replace("_", " ")}
                      </div>
                    </div>
                    <button
                      className="reply-btn"
                      onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
                    >
                      <MessageSquare size={16} />
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </motion.div>
        )}
        {/* Users Tab */}
        {activeTab === "users" && (
          <motion.div
            key="users"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            className="tab-content"
          >
            <div className="tab-header">
              <h2>User Management</h2>
              <div className="tab-actions">
                <button className="btn-export" onClick={exportCSV}>
                  Export
                </button>
              </div>
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <td>
                        <div className="user-cell">
                          <div className="avatar small">
                            {user.profile_image ? (
                              <img
                                src={user.profile_image}
                                alt={user.name}
                              />
                            ) : (
                              <div className="avatar-fallback">
                                {user.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          {user.name}
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <div className={`role-badge ${user.role}`}>
                          {user.role}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`status-badge ${user.status || "active"}`}
                        >
                          {user.status || "active"}
                        </div>
                      </td>
                      <td>{new Date(user.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="action-buttons">
                          {(() => {
                            const isSystemSupport =
                              user.name === "System Support";
                            const isSelf = loggedInUser?.email === user.email;

                            if (isSystemSupport || isSelf) return null;

                            return (
                              <>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  className="btn-icon edit"
                                  onClick={() =>
                                    setRoleModal({
                                      show: true,
                                      userId: user.id,
                                      currentRole: user.role,
                                    })
                                  }
                                >
                                  <Edit2 size={16} />
                                </motion.button>

                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  className="btn-icon delete"
                                  onClick={() =>
                                    setDeleteModal({
                                      show: true,
                                      type: "user",
                                      id: user.id,
                                    })
                                  }
                                >
                                  <Trash2 size={16} />
                                </motion.button>
                              </>
                            );
                          })()}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Cars Tab */}
        {activeTab === "cars" && (
          <motion.div
            key="cars"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            className="tab-content"
          >
            <div className="tab-header">
              <h2>Car Management</h2>
              <div className="tab-actions">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-primary"
                  onClick={() =>
                    navigate("/admin/add-car", {
                      state: { from: "admin" },
                    })
                  }
                >
                  <Car size={16} />
                  Add New Car
                </motion.button>
              </div>
            </div>

            <div className="cars-grid">
              {filteredCars.map((car) => (
                <motion.div
                  key={car.id}
                  className="car-card"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -5 }}
                >
                  <div className="car-image">
                    <img
                      src={imageOr(car.image_url)}
                      onError={fallbackImage()}
                      alt={`${car.brand} ${car.model}`}
                    />
                  </div>
                  <div className="car-info">
                    <h4>
                      {car.brand} {car.model}
                    </h4>
                    <p className="car-price">${car.price_per_day}/day</p>
                    <p className="car-location">
                      {car.city}, {car.state}
                    </p>
                    <div className="car-stats">
                      <span>{car.year}</span>
                      <span>{car.transmission}</span>
                      <span>{car.fuel_type}</span>
                    </div>
                  </div>
                  <div className="car-actions">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="btn-icon edit"
                      onClick={() =>
                        navigate(`/admin/edit-car/${car.id}`, {
                          state: { car, from: "admin" },
                        })
                      }
                    >
                      <Edit2 size={16} />
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="btn-icon delete"
                      onClick={() =>
                        setDeleteModal({
                          show: true,
                          type: "car",
                          id: car.id,
                          name: `${car.brand} ${car.model}`,
                        })
                      }
                    >
                      <Trash2 size={16} />
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Bookings Tab */}
        {activeTab === "bookings" && (
          <motion.div
            key="bookings"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            className="tab-content"
          >
            <div className="tab-header">
              <h2>Booking Management</h2>
              <div className="tab-filters">
                <button
                  className={`filter-btn ${
                    bookingFilter === "all" ? "active" : ""
                  }`}
                  onClick={() => setBookingFilter("all")}
                >
                  All
                </button>
                <button
                  className={`filter-btn ${
                    bookingFilter === "pending" ? "active" : ""
                  }`}
                  onClick={() => setBookingFilter("pending")}
                >
                  Pending
                </button>
                {/* <button
                  className={`filter-btn ${
                    bookingFilter === "approved" ? "active" : ""
                  }`}
                  onClick={() => setBookingFilter("approved")}
                >
                  Approved
                </button> */}
                <button
                  className={`filter-btn ${
                    bookingFilter === "completed" ? "active" : ""
                  }`}
                  onClick={() => setBookingFilter("completed")}
                >
                  Completed
                </button>
                <button
                  className={`filter-btn ${
                    bookingFilter === "cancelled" ? "active" : ""
                  }`}
                  onClick={() => setBookingFilter("cancelled")}
                >
                  Cancelled
                </button>
              </div>
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Car</th>
                    <th>User</th>
                    <th>Dates</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((booking) => (
                    <motion.tr
                      key={booking.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <td>#{booking.id}</td>
                      <td>
                        <div className="car-cell">
                          <div className="car-thumb">
                            <img
                              src={imageOr(booking.car_image)}
                              onError={fallbackImage(DEFAULT_CAR_IMAGE)}
                              alt="Car"
                            />
                          </div>
                          {booking.car_name}
                        </div>
                      </td>
                      <td>{booking.user_name}</td>
                      <td>
                        {new Date(booking.start_date).toLocaleDateString()} -{" "}
                        {new Date(booking.end_date).toLocaleDateString()}
                      </td>
                      <td>${booking.total_price}</td>
                      <td>
                        <div className={`status-badge ${booking.status}`}>
                          {booking.status}
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          {(booking.status === "pending" ||
                            booking.status === "approved") && (
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              className="btn-icon cancel"
                              onClick={() => cancelBooking(booking.id)}
                            >
                              <XCircle size={16} />
                            </motion.button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Tickets Tab */}
        {activeTab === "tickets" && (
          <motion.div
            key="tickets"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            className="tab-content"
          >
            <div className="tab-header">
              <h2>Support Tickets</h2>
              <span className="badge">{tickets.length} Tickets</span>
            </div>

            <div className="tickets-list">
              {filteredTickets.map((ticket) => (
                <motion.div
                  key={ticket.id}
                  className="ticket-card"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ x: 5 }}
                >
                  <div className="ticket-header">
                    <div className="ticket-info">
                      <h4>{ticket.subject}</h4>
                      <p className="ticket-user">
                        From: {ticket.user_name || "Unknown User"}
                      </p>
                    </div>
                    <div className="ticket-meta">
                      <span className="ticket-date">
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </span>
                      <span
                        className={`ticket-status ${
                          ticket.status === "closed" ? "closed" : "open"
                        }`}
                      >
                        {ticket.status.charAt(0).toUpperCase() +
                          ticket.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  <div className="ticket-message">
                    <p>{ticket.message}</p>
                  </div>

                  {ticket.status !== "closed" && (
                    <div className="ticket-reply">
                      <textarea
                        placeholder="Type your reply here..."
                        value={
                          selectedBooking?.id === ticket.id ? ticketReply : ""
                        }
                        onChange={(e) => setTicketReply(e.target.value)}
                        onFocus={() => setSelectedBooking(ticket)}
                      />
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="btn-primary"
                        onClick={() => replyToTicket(ticket.id)}
                      >
                        Send Reply
                      </motion.button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {roleModal.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() =>
              setRoleModal({ show: false, userId: "", currentRole: "" })
            }
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="modal-content"
              onClick={(e) => e.stopPropagation()}
            >
              <h3>Change User Role</h3>
              <p>Select new role for user:</p>
              <div className="role-options">
                {["user", "host", "admin"].map((role) => (
                  <button
                    key={role}
                    className={`role-option ${
                      roleModal.currentRole === role ? "active" : ""
                    }`}
                    onClick={() => changeUserRole(roleModal.userId, role)}
                  >
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </button>
                ))}
              </div>
              <button
                className="btn-secondary"
                onClick={() =>
                  setRoleModal({ show: false, userId: "", currentRole: "" })
                }
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}

        {deleteModal.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setDeleteModal({ show: false, type: "", id: "" })}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="modal-content danger"
              onClick={(e) => e.stopPropagation()}
            >
              <AlertCircle size={48} className="warning-icon" />
              <h3>Confirm Deletion</h3>
              <p>
                Are you sure you want to delete this {deleteModal.type}? This
                action cannot be undone.
              </p>
              <div className="modal-actions">
                <button
                  className="btn-danger"
                  onClick={() => {
                    if (deleteModal.type === "car") {
                      deleteCar(deleteModal.id);
                    }

                    if (deleteModal.type === "user") {
                      deleteUser(deleteModal.id);
                    }

                  }}
                >
                  Delete
                </button>
                <button
                  className="btn-secondary"
                  onClick={() =>
                    setDeleteModal({ show: false, type: "", id: "" })
                  }
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;
