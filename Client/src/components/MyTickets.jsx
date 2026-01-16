import React, { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";
import "../styles/MyTickets.css";

const API_BASE = "http://localhost:5000/api/support";

const MyTickets = () => {
  const { user } = useContext(AuthContext);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchTickets();
  }, [user]);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_BASE}/mytickets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTickets(res.data);
    } catch (err) {
      console.error("Failed to fetch tickets", err);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <p>Please log in to view your support tickets.</p>;

  if (loading) return <p>Loading tickets...</p>;

  if (tickets.length === 0) return <p>No support tickets found.</p>;

  return (
    <div className="my-tickets-container">
      <h2>My Support Tickets</h2>
      {tickets.map((ticket) => (
        <div key={ticket.id} className="ticket-card">
          <h4>{ticket.subject}</h4>
          <p>{ticket.message}</p>
          <p>
            <strong>Status:</strong> {ticket.status}
          </p>
          <div className="replies">
            {ticket.replies?.map((reply) => (
              <div key={reply.id} className="reply">
                <strong>{reply.senderName}:</strong> {reply.reply}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default MyTickets;
