import React, { useEffect, useState } from "react";
import axios from "axios";
import "../styles/AdminReplyPage.css";
import { useNavigate, useParams } from "react-router-dom";

const API_BASE = "http://localhost:5000/api/support";

const AdminReplyPage = () => {
  const navigate = useNavigate();

  const { ticketId } = useParams();

  const [ticket, setTicket] = useState(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        console.log("Fetching ticket:", `${API_BASE}/public/${ticketId}`);
        const res = await axios.get(`${API_BASE}/public/${ticketId}`);
        console.log("Response:", res.data);
        setTicket(res.data);
      } catch (err) {
        console.error("Full error:", err);
        console.error("Error response:", err.response?.data);
        alert("Ticket not found or link expired");
      } finally {
        setLoading(false);
      }
    };
    fetchTicket();
  }, [ticketId]);

  const sendReply = async () => {
    if (!reply.trim()) return alert("Reply cannot be empty");

    setSending(true);
    try {
      await axios.post(`${API_BASE}/public/${ticketId}/reply`, { reply });
      setSuccess(true);
      setTimeout(() => {
        navigate("/admin/dashboard");
      }, 2000);
    } catch (err) {
      console.error(err);
      alert("Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div className="admin-reply-page">Loading ticket...</div>;
  if (!ticket) return <div className="admin-reply-page">Ticket not found.</div>;

  return (
    <div className="admin-reply-page">
      <div className="reply-card">
        <h1 className="brand">AUTOINNOVATES</h1>
        <h2>Support Ticket Reply</h2>

        <div className="ticket-info">
          <p>
            <strong>Subject:</strong> {ticket.subject}
          </p>
          <p>
            <strong>User Message:</strong>
          </p>
          <div className="ticket-message">{ticket.message}</div>
        </div>

        {success ? (
          <div className="success-box">
            ✅ Reply sent successfully
            <p>Redirecting back to dashboard...</p>
          </div>
        ) : (
          <>
            <textarea
              placeholder="Write your professional response here..."
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={6}
            />

            <button className="send-btn" onClick={sendReply} disabled={sending}>
              {sending ? "Sending..." : "Send Reply"}
            </button>
          </>
        )}

        <footer>© AUTOINNOVATES Support Team</footer>
      </div>
    </div>
  );
};

export default AdminReplyPage;
