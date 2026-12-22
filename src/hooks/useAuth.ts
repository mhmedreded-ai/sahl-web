import { useEffect, useState } from "react";

export const SESSION_KEY = "sahl_session";
export const USERS_KEY = "sahl_users";

export type StoredUser = {
  id: string;
  email: string;
  password: string;
  full_name: string;
  phone: string;
  is_admin: boolean;
  created_at: string;
  avatar?: string;
};

export type LocalUser = {
  id: string;
  email: string;
  user_metadata: { full_name?: string; phone?: string };
  is_admin?: boolean;
  avatar?: string;
};

function genId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function loadUsers(): StoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadSession(): LocalUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(user: LocalUser | null) {
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(SESSION_KEY);
}

function seedDefaultAdmin() {
  const users = loadUsers();
  if (users.find((u) => u.email === "admin@test.com")) return;
  users.push({
    id: genId(),
    email: "admin@test.com",
    password: "admin123",
    full_name: "المشرف العام",
    phone: "01090001234",
    is_admin: true,
    created_at: new Date().toISOString(),
  });
  saveUsers(users);
}

export function useAuth() {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    seedDefaultAdmin();
    setUser(loadSession());
    setLoading(false);
  }, []);

  return {
    user,
    loading,
    signOut: () => {
      saveSession(null);
      setUser(null);
    },
    login: async (email: string, password: string) => {
      const users = loadUsers();
      const found = users.find((u) => u.email === email && u.password === password);
      if (!found) return { error: new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة") };
      const sess: LocalUser = {
        id: found.id,
        email: found.email,
        user_metadata: { full_name: found.full_name, phone: found.phone },
        is_admin: found.is_admin,
        avatar: found.avatar,
      };
      saveSession(sess);
      setUser(sess);
      return { error: null };
    },
    signUp: async (email: string, password: string, fullName?: string, phone?: string) => {
      const users = loadUsers();
      if (users.find((u) => u.email === email)) {
        return { error: new Error("البريد الإلكتروني مستخدم بالفعل") };
      }
      const id = genId();
      const now = new Date().toISOString();
      const isAdmin = users.length === 0;
      const newUser: StoredUser = {
        id,
        email,
        password,
        full_name: fullName ?? "",
        phone: phone ?? "",
        is_admin: isAdmin,
        created_at: now,
      };
      users.push(newUser);
      saveUsers(users);
      const sess: LocalUser = {
        id,
        email,
        user_metadata: { full_name: fullName, phone },
        is_admin: isAdmin,
      };
      saveSession(sess);
      setUser(sess);
      return { error: null };
    },
    updateProfile: async (data: {
      full_name?: string;
      phone?: string;
      password?: string;
      avatar?: string;
    }) => {
      const users = loadUsers();
      const idx = users.findIndex((u) => u.id === user?.id);
      if (idx === -1) return { error: new Error("المستخدم غير موجود") };
      if (data.full_name !== undefined) users[idx].full_name = data.full_name;
      if (data.phone !== undefined) users[idx].phone = data.phone;
      if (data.password !== undefined) users[idx].password = data.password;
      if (data.avatar !== undefined) users[idx].avatar = data.avatar;
      saveUsers(users);
      const updated = users[idx];
      const sess: LocalUser = {
        id: updated.id,
        email: updated.email,
        user_metadata: { full_name: updated.full_name, phone: updated.phone },
        is_admin: updated.is_admin,
        avatar: updated.avatar,
      };
      saveSession(sess);
      setUser(sess);
      return { error: null };
    },
  };
}
