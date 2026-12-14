import { useState } from "react";

function UserProfile({ user, onUpdate }) {
  const [name, setName] = useState(user?.name || "");
  const [message, setMessage] = useState("");

  function handleUpdate(e) {
    e.preventDefault();

    const updatedUser = {
      ...user,
      name: name
    };

    onUpdate(updatedUser);

    setMessage("Your profile has been updated.");
  }

  return (
    <div className="form-container">
      <h2>Your profile</h2>

      <form onSubmit={handleUpdate}>
        <label>Full name</label>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <label>Email address</label>

        <input
          type="email"
          value={user?.email || ""}
          disabled
        />

        <button type="submit">Save changes</button>
      </form>

      {message && <p>{message}</p>}
    </div>
  );
}

export default UserProfile;
