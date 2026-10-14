# .NET backend setup

## Request path

Browser → same-origin `/api/auth` or `/api/pos` → shared proxy → .NET → SQL Server.
The .NET backend owns signed sessions, seller identity, role checks, optimistic
concurrency, input validation, audit records, and transaction safety. The proxy
does not create sessions, access SQL, or retry writes.

## Development modes

- `npm.cmd run dev:local` selects `http://127.0.0.1:5081` explicitly.
- `npm.cmd run dev` defaults to that address; `PORK_POS_DOTNET_API_URL` can
  select a different approved local port in this mode.
- `npm.cmd run dev:remote` selects `https://pork-store-api.nextgensea.com` explicitly;
  `dev:test` remains an alias.
- Stop the old frontend process before switching. A running process retains
  its original configuration.

Never disable TLS verification. An unavailable backend produces an error;
there is no fallback data store or client-side seeded catalog.

## Vercel environment

Set `PORK_POS_DOTNET_API_URL=https://pork-store-api.nextgensea.com` in the intended Vercel
environment. Keep it server-only. A deployed function cannot reach the backend
on your computer's loopback address.

Use exact `ALLOWED_ORIGINS` for controlled custom frontend domains when needed.
The proxy checks browser origins before contacting .NET. It uses the configured
upstream origin for the server-to-server request; arbitrary forwarded-host or
browser-supplied destination headers must not choose the backend or trusted
origin. Do not allow every origin to fix a login failure.

The backend session cookie must be HttpOnly, host-only (`Domain` omitted),
`Path=/`, and Secure for HTTPS deployment. Cookie issuance, validation, expiry,
and logout remain owned by .NET. Test sign-in, reload, expiry, logout, and a
denied role through the actual Preview URL before deployment.

Do not add database passwords, PIN pepper, or session keys to Vercel frontend
variables. The .NET server keeps those settings. Retired provider variables in
an existing local/Vercel environment are ignored by this version; removing
stored remote variables is a separate deployment-settings operation.

## Verification and release

1. Run `npm.cmd run verify` locally. Its action registry check compares the
   frontend and proxy contract, not the deployed .NET binary.
2. Verify the intended .NET `/health/ready` endpoint using validated HTTPS.
3. Run the local UI with `dev:remote`; check auth state and protected reads.
4. Deploy an explicitly authorized Preview with the matching server variable.
5. Confirm actual login/logout, cookie persistence, role-denied responses,
   critical CRUD, conflict handling, and PDFs against that Preview. Use only
   authorized `TST-QA-` data and track cleanup.
6. Record the Git revision, .NET version, Vercel rollback deployment, and any
   outstanding test-data or functional issues before a production release.

The current .NET limiter identifies requests by its remote IP. A Vercel proxy
can aggregate several users behind one upstream IP, including the login quota.
Validate expected concurrency before production. A backend change to accept
forwarded client IPs must define trusted proxies; blindly trusting client
`X-Forwarded-For` is not a fix.

This repository does not publish the .NET backend, alter its database, or apply
schema migrations. Those operations belong to the sibling backend project.
