import { useState, useEffect, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";

const Profile = () => {

const { user, setUser } = useContext(AuthContext);

const [form, setForm] = useState({
name: "",
email: ""
});

const [passwords, setPasswords] = useState({
currentPassword: "",
newPassword: ""
});

const headers = {
Authorization: "Bearer " + localStorage.getItem("token")
};

// 🔹 Fetch user profile
const fetchProfile = async () => {
try {
const res = await API.get("/users/me", { headers });


  setForm({
    name: res.data.name || "",
    email: res.data.email || ""
  });

} catch (err) {
  console.log(err);
}


};

useEffect(() => {
fetchProfile();
}, []);

// 🔹 Update profile
const updateProfile = async () => {
try {
const res = await API.put("/users/profile", form, { headers });



  // update context (important)
//   setUser(prev => ({
//     ...prev,
//     name: form.name
//   }));
if (res.data?.user) {
      setUser(prev => ({
        ...prev,
        ...res.data.user
      }));
    }
  toast.success("Profile updated");


} catch (err) {
    console.log(err);
  toast.error(err.response?.data?.msg || "Error updating profile");
}


};

// 🔹 Change password
const changePassword = async () => {
try {
await API.put("/users/change-password", passwords, { headers });


  toast.success("Password changed");

  setPasswords({
    currentPassword: "",
    newPassword: ""
  });

} catch (err) {
  toast.error(err.response?.data?.msg || "Error changing password");
}


};

return ( <div className="p-6 max-w-lg mx-auto space-y-6">


  <h2 className="text-2xl font-semibold">My Profile</h2>

  {/* ===== PROFILE INFO ===== */}
  <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow space-y-4">

    <div>
      <label className="text-sm text-slate-500">Name</label>
      <input
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="w-full px-3 py-2 rounded-lg border"
      />
    </div>

    <div>
      <label className="text-sm text-slate-500">Email</label>
      <input
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full px-3 py-2 rounded-lg border"
      />
    </div>

    <button
      onClick={updateProfile}
      className="bg-blue-600 text-white px-4 py-2 rounded-lg"
    >
      Save Changes
    </button>

  </div>

  {/* ===== CHANGE PASSWORD ===== */}
  <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow space-y-4">

    <h3 className="font-semibold">Change Password</h3>

    {/* <input
      type="password"
      placeholder="Current Password"
      value={passwords.currentPassword}
      onChange={(e) =>
        setPasswords({ ...passwords, currentPassword: e.target.value })
      }
      className="w-full px-3 py-2 rounded-lg border"
    />

    <input
      type="password"
      placeholder="New Password"
      value={passwords.newPassword}
      onChange={(e) =>
        setPasswords({ ...passwords, newPassword: e.target.value })
      }
      className="w-full px-3 py-2 rounded-lg border"
    /> */}
    <form autoComplete="off">

        <input
            type="password"
            name="currentPassword"
            autoComplete="new-password"
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) =>
            setPasswords({ ...passwords, currentPassword: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border mb-3"
        />

        <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            placeholder="New Password"
            value={passwords.newPassword}
            onChange={(e) =>
            setPasswords({ ...passwords, newPassword: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border mb-3"
        />

    </form>

    <button
      onClick={changePassword}
      className="bg-green-600 text-white px-4 py-2 rounded-lg"
    >
      Update Password
    </button>

  </div>

</div>


);
};

export default Profile;
