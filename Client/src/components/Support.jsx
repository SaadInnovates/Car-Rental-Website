import React, { useState } from "react";
import axios from "axios";
import "../styles/Support.css";

const Support = () => {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const submit = async () => {
    await axios.post("/api/support", { subject, message });
    alert("Ticket submitted");
  };

  return (
    <div className="support">
      <h2>Support</h2>
      <input
        placeholder="Subject"
        onChange={(e) => setSubject(e.target.value)}
      />
      <textarea
        placeholder="Describe your issue"
        onChange={(e) => setMessage(e.target.value)}
      />
      <button onClick={submit}>Submit</button>
    </div>
  );
};

export default Support;
