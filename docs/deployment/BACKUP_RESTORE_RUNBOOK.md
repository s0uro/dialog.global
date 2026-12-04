# DIALOG — Database backup and restore runbook (Neon)

> **Status (2026-12-04): written, not yet tested.** The steps below follow Neon's branching
> model; nobody has run a restore of the DIALOG database yet. The owner runs the drill in
> section 3 and records the result in section 5. Neon's dashboard changes over time, so the
> button names may differ slightly.

## 1. What protects the data today

- Neon keeps a **history (restore) window** for the project. On the free plan it is short (hours
  to about a day, depending on the plan in effect). Inside that window any moment can be
  restored. Outside it, the data is gone.
- No separate off-site backup (`pg_dump`) is scheduled. For a demo with synthetic data this is
  acceptable. **Before real users, add a daily `pg_dump` to separate storage** (section 4).

## 2. Restore when something went wrong (incident)

1. Write down the time (UTC) **before** the problem happened.
2. Neon → project → **Branches** → **Create branch** → choose "from a point in time" → enter
   that time. This makes a copy; the live database is not touched.
3. Check the copy: Neon → SQL editor on the new branch →
   `select count(*) from glucotrack.users; select max(created_at_utc) from glucotrack.glucose_readings;`
   (counts only; do not export rows).
4. If the copy is right, either:
   - **Restore in place:** Neon → main branch → **Restore** → same point in time (Neon keeps a
     backup branch of the state it replaces), or
   - **Switch over:** copy the new branch's connection string into Render `DATABASE_URL` and
     redeploy.
5. Sign in to the site and check a demo account.
6. Record what happened in the incident note ([../security/INCIDENT_RESPONSE.md](../security/INCIDENT_RESPONSE.md)).

## 3. Restore drill (owner, about 15 minutes, no risk to the live data)

1. Neon → Branches → Create branch from **now minus 1 hour**, name it `restore-drill-YYYYMMDD`.
2. Run the two count queries from step 3 above on the drill branch and on main. The drill branch
   may have slightly fewer rows; it must not be empty or fail.
3. Optional: point a local API at the drill branch (`ConnectionStrings__GlucoTrack` in your
   terminal only, never committed) and sign in with a demo account.
4. Delete the drill branch (it uses free-plan storage).
5. Fill in section 5.

## 4. Before real users

- Paid Neon plan with a longer history window (cost: owner approval needed).
- Daily `pg_dump --format=custom` from a scheduled job to encrypted storage in the EU, kept 30
  days; test a `pg_restore` into an empty database monthly.
- Make the API connect with a least-privilege role and run migrations separately (see
  DEPLOYMENT_GUIDE "Database rights at runtime").

## 5. Drill log

| Date | Who | Point in time | Result      | Time taken | Notes |
| ---- | --- | ------------- | ----------- | ---------- | ----- |
| —    | —   | —             | not run yet | —          | —     |
