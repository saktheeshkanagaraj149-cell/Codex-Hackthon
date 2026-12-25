# Site Anomaly Notes

Reviewed site: https://hms-medico-77w5.vercel.app/#overview

## Observed anomalies

- **Dashboard and list counts disagree.** The overview shows 777 total patients and 2,282 care team members. The Patients page shows 2,280 records, while the Care team page shows 777 records.
- **Appointment dates and times look malformed.** The overview shows dates such as “Jan 1, 1” and visits with end times before their start times, such as 10:00–09:00.
- **Several pages remained on a loading message.** Appointments, Medical records, Laboratory, and Pharmacy still displayed “Loading…” during the check, so their loaded states could not be assessed.
- **Service status did not finish checking.** The Service status page continued to show “Checking all nine services…” across repeated reads.
- **Some patient data looks implausible or incomplete.** The patient list included dates of birth in 2030 and 2040, and a phone number displayed as `0000000123`.

## Scope and limits

This was a read-only check of the rendered website. No records were added, edited, or deleted. These are visible observations; their underlying causes have not been confirmed. Loading states may be transient, and the site should be revisited to determine whether they resolve.
