
// Thin wrapper around the Flask API.
// Session lives in an httpOnly cookie.
export class AuthError extends Error {}

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const apiUrl = (path) => `${API_BASE}/api${path}`;

async function call(method, path, body, isForm = false) {
  const opts = {
    method,
    credentials: API_BASE ? "include" : "same-origin",
    headers: { "X-Requested-With": "TaxSync" }
  };

  if (body !== undefined) {
    if (isForm) opts.body = body;
    else {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
  }

  let res;
  try {
    res = await fetch(apiUrl(path), opts);
  } catch {
    throw new Error("Can't reach the backend. Check that the backend is running.");
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = res.status === 401
      ? new AuthError(data.error || "Please log in")
      : new Error(data.error || `Request failed (${res.status})`);

    err.code = data.code;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => call("GET", "/health"),
  register: (email, password, consent, model_improvement) =>
    call("POST", "/auth/register", { email, password, consent, model_improvement }),
  login: (email, password) => call("POST", "/auth/login", { email, password }),
  login2fa: (ticket, code) => call("POST", "/auth/login/2fa", { ticket, code }),
  forgotPassword: (email) => call("POST", "/auth/password/forgot", { email }),
  resetPassword: (token, password) => call("POST", "/auth/password/reset", { token, password }),
  verifyEmail: (token) => call("POST", "/auth/verify", { token }),
  resendVerification: (email) => call("POST", "/auth/verify/resend", { email }),
  changePassword: (current_password, new_password) =>
    call("POST", "/auth/password/change", { current_password, new_password }),
  logoutEverywhere: () => call("POST", "/auth/sessions/revoke"),
  setEmails: (settings) => call("PUT", "/auth/me/emails", settings),
  adminUsers: () => call("GET", "/admin/users"),
  adminDeleteUsers: (ids) => call("POST", "/admin/users/delete", { ids }),
  exportUrl: (id, format) => apiUrl(`/cases/${id}/export?format=${format}`),
  notice: (lang) => call("GET", `/privacy/notice?lang=${lang}`),
  consents: () => call("GET", "/me/consents"),
  setConsents: (body) => call("PUT", "/me/consents", body),
  myDataUrl: apiUrl("/me/data"),
  twoFactorSetup: () => call("POST", "/auth/2fa/setup"),
  twoFactorEnable: (code) => call("POST", "/auth/2fa/enable", { code }),
  twoFactorDisable: (password, code) =>
    call("POST", "/auth/2fa/disable", { password, code }),
  deleteAccount: (password) => call("DELETE", "/auth/me", { password }),
  modelHealth: (days = 7) => call("GET", `/admin/models?days=${days}`),
  logout: () => call("POST", "/auth/logout"),
  me: () => call("GET", "/auth/me"),
  newCase: (user_inputs = {}) => call("POST", "/cases", { user_inputs }),
  getCase: (id) => call("GET", `/cases/${id}`),
  upload: (id, files, password) => {
    const fd = new FormData();
    for (const f of files) fd.append("files", f);
    if (password) fd.append("password", password);
    return call("POST", `/cases/${id}/documents`, fd, true);
  },
  job: (jobId) => call("GET", `/jobs/${jobId}`),
  editDocument: (id, docId, changes) =>
    call("PUT", `/cases/${id}/documents/${docId}`, changes),
  reprocess: (id, docId, doc_type) =>
    call("POST", `/cases/${id}/documents/${docId}/reprocess`, { doc_type }),
  deleteDocument: (id, docId) =>
    call("DELETE", `/cases/${id}/documents/${docId}`),
  deductions: (id) => call("GET", `/cases/${id}/deductions`),
  setInputs: (id, inputs) => call("PUT", `/cases/${id}/inputs`, inputs),
  calculate: (id) => call("POST", `/cases/${id}/calculate`),
  deleteCase: (id) => call("DELETE", `/cases/${id}`),
  reportUrl: (id, lang = "en") =>
    apiUrl(`/cases/${id}/report${lang === "hi" ? "?lang=hi" : ""}`),
  listCases: () => call("GET", "/cases"),
  simulate: (id, body) => call("POST", `/cases/${id}/simulate`, body),
  pageUrl: (id, docId, n) => apiUrl(`/cases/${id}/documents/${docId}/pages/${n}`),
  optimize: (id) => call("GET", `/cases/${id}/optimize`),
  itr1: (id, regime) => call("GET", `/cases/${id}/itr1?regime=${regime}`),
  itr1Url: (id, regime) => apiUrl(`/cases/${id}/itr1/file?regime=${regime}`),
  hra: (body) => call("POST", "/tools/hra", body),
};

/* Follow a background job using SSE, with polling fallback. */
export function followJob(jobId, onUpdate) {
  return new Promise((resolve) => {
    let finished = false, poll = null, quiet = null;

    const done = (j) => {
      if (finished) return;
      finished = true;
      es?.close();
      clearInterval(poll);
      clearTimeout(quiet);
      resolve(j);
    };

    const handle = (j) => {
      onUpdate(j);
      if (j.status === "done" || j.status === "failed") done(j);
    };

    const startPolling = () => {
      if (poll || finished) return;
      es?.close();
      poll = setInterval(async () => {
        try {
          handle(await api.job(jobId));
        } catch {
          // Keep trying.
        }
      }, 700);
    };

    let es = null;

    try {
      es = new EventSource(apiUrl(`/jobs/${jobId}/events`), {
        withCredentials: !!API_BASE
      });

      const arm = () => {
        clearTimeout(quiet);
        quiet = setTimeout(startPolling, 4000);
      };

      arm();
      es.onmessage = (e) => {
        arm();
        handle(JSON.parse(e.data));
      };
      es.onerror = () => {
        if (!finished) startPolling();
      };
    } catch {
      startPolling();
    }
  });
}
