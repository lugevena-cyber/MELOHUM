(function () {
  if(window.MELD_BACKEND_CONFIG?.enabled&&window.MeldLocalCloud){window.MeldCloud=window.MeldLocalCloud;return;}
  const SESSION_KEY = "meld.cloud.session";
  const config = window.MELD_CLOUD_CONFIG || {};
  const baseUrl = String(config.supabaseUrl || "").replace(/\/+$/, "");
  const anonKey = String(config.supabaseAnonKey || "");

  function configured() {
    if(typeof location!=='undefined'&&location.protocol==='file:')return false;
    return Boolean(
      baseUrl.startsWith("https://") &&
        anonKey.length > 20 &&
        !baseUrl.includes("YOUR_") &&
        !anonKey.includes("YOUR_")
    );
  }

  function readSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch {
      return null;
    }
  }

  function writeSession(session) {
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // The in-memory session still works for the current page.
    }
  }

  function normalizeSession(data) {
    if (!data?.access_token || !data?.user) return null;
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token || "",
      expires_at: Date.now() + Math.max(30, Number(data.expires_in) || 3600) * 1000,
      user: {
        id: data.user.id,
        email: data.user.email || "",
      },
    };
  }

  async function parseResponse(response) {
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!response.ok) {
      const message =
        data?.msg ||
        data?.message ||
        data?.error_description ||
        data?.error ||
        `云端请求失败 (${response.status})`;
      throw new Error(message);
    }
    return data;
  }

  function authHeaders(token) {
    return {
      apikey: anonKey,
      Authorization: `Bearer ${token || anonKey}`,
      "Content-Type": "application/json",
    };
  }

  async function authRequest(path, options = {}) {
    if (!configured()) throw new Error("尚未配置 Supabase");
    return parseResponse(
      await fetch(`${baseUrl}/auth/v1${path}`, {
        ...options,
        headers: {
          ...authHeaders(),
          ...(options.headers || {}),
        },
      })
    );
  }

  async function signIn(email, password) {
    const data = await authRequest("/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const session = normalizeSession(data);
    if (!session) throw new Error("登录响应中没有有效会话");
    writeSession(session);
    return session;
  }

  async function signUp(email, password) {
    const data = await authRequest("/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const session = normalizeSession(data);
    if (session) writeSession(session);
    return { session, needsConfirmation: !session, user: data.user };
  }

  async function refreshSession(session) {
    if (!session?.refresh_token) return null;
    const data = await authRequest("/token?grant_type=refresh_token", {
      method: "POST",
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    const refreshed = normalizeSession(data);
    if (refreshed) writeSession(refreshed);
    return refreshed;
  }

  async function restoreSession() {
    let session = readSession();
    if (!session) return null;
    if (session.expires_at && session.expires_at < Date.now() + 60_000) {
      try {
        session = await refreshSession(session);
      } catch {
        session = null;
      }
    }
    if (!session) writeSession(null);
    return session;
  }

  async function signOut() {
    const session = readSession();
    writeSession(null);
    if (!configured() || !session?.access_token) return;
    try {
      await fetch(`${baseUrl}/auth/v1/logout`, {
        method: "POST",
        headers: authHeaders(session.access_token),
      });
    } catch {
      // Local session is already removed.
    }
  }

  async function restRequest(path, options = {}, session = readSession()) {
    if (!configured()) throw new Error("尚未配置 Supabase");
    if (!session?.access_token) throw new Error("请先登录云端账户");
    return parseResponse(
      await fetch(`${baseUrl}/rest/v1${path}`, {
        ...options,
        headers: {
          ...authHeaders(session.access_token),
          ...(options.headers || {}),
        },
      })
    );
  }

  let projectOwner = null;
  let projectWrites = Promise.resolve();
  const projectVersions = new Map();

  async function fetchProjects() {
    const session = readSession();
    const rows = await restRequest("/projects?select=id,payload,updated_at&order=updated_at.desc", {}, session);
    projectOwner = session.user.id;
    projectVersions.clear();
    for (const row of rows || []) projectVersions.set(row.id, row.updated_at);
    return (rows || []).map(row => row.payload).filter(project => project?.id);
  }

  function queueProjectWrite(session, write) {
    const next = projectWrites.catch(() => {}).then(() => {
      if (!session?.user?.id || projectOwner !== session.user.id || readSession()?.user?.id !== projectOwner) {
        throw new Error("请重新加载云端作品后再保存");
      }
      return write();
    });
    projectWrites = next;
    return next;
  }

  async function upsertProjects(projects, session = readSession()) {
    const changes = JSON.parse(JSON.stringify(projects));
    if (!changes.length) return [];
    return queueProjectWrite(session, async () => {
      const saved = [];
      for (const project of changes) {
        const previous = projectVersions.get(project.id);
        const updatedAt = new Date(Math.max(Date.now(), (Date.parse(previous) || 0) + 1)).toISOString();
        const row = { id: project.id, user_id: session.user.id, payload: project, updated_at: updatedAt };
        const filter = previous
          ? `?id=eq.${encodeURIComponent(project.id)}&updated_at=eq.${encodeURIComponent(previous)}`
          : "";
        const result = await restRequest("/projects" + filter, {
          method: previous ? "PATCH" : "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(row),
        }, session);
        if (!result?.length) throw new Error("云端作品已在其他设备修改，请保留本机编辑后刷新");
        projectVersions.set(project.id, result[0].updated_at || updatedAt);
        saved.push(result[0]);
      }
      return saved;
    });
  }

  async function deleteProject(id) {
    if (!id) return [];
    const session = readSession();
    return queueProjectWrite(session, async () => {
      const previous = projectVersions.get(id);
      if (!previous) throw new Error("请刷新云端作品后再删除");
      const result = await restRequest(
        `/projects?id=eq.${encodeURIComponent(id)}&updated_at=eq.${encodeURIComponent(previous)}`,
        { method: "DELETE", headers: { Prefer: "return=representation" } }, session
      );
      if (!result?.length) throw new Error("云端作品已被修改或移除，请刷新后重试");
      projectVersions.delete(id);
      return result;
    });
  }

  async function fetchPatches() {
    const rows = await restRequest("/patches?select=payload&order=updated_at.desc");
    return (Array.isArray(rows) ? rows : [])
      .map((row) => row.payload)
      .filter((patch) => patch?.id);
  }

  async function upsertPatches(patches, session = readSession()) {
    if (!patches.length) return [];
    const rows = patches.map((patch) => ({
      id: patch.id,
      user_id: session.user.id,
      payload: patch,
      updated_at: new Date(patch.createdAt || Date.now()).toISOString(),
    }));
    return restRequest(
      "/patches?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(rows),
      },
      session
    );
  }

  async function deletePatch(id) {
    if (!id) return [];
    return restRequest(`/patches?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
  }

  window.MeldCloud = {
    configured,
    signIn,
    signUp,
    restoreSession,
    signOut,
    fetchProjects,
    upsertProjects,
    deleteProject,
    fetchPatches,
    upsertPatches,
    deletePatch,
  };
})();
