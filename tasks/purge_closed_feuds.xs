// Task: Purge closed feuds whose delete_at has passed
// Runs daily to permanently delete closed feuds scheduled for deletion

task "purge_closed_feuds" cron="0 3 * * *" {
  // Only run once per day at 3:00 AM UTC

  // Define closed statuses
  let closed_statuses = ["ended", "completed", "cancelled", "disputed", "refunded"]

  // Query feuds that are closed and have delete_at in the past
  db.query feud {
    where = $in($db.feud.status, closed_statuses) && $db.feud.delete_at != null && $db.feud.delete_at <= $now()
  } as $expired_feuds

  foreach $expired_feuds as $feud {
    try_catch {
      // Delete feud by id
      db.del feud {
        field_name = "id"
        field_value = $feud.id
      }
      // Optionally: delete related records in other tables (cascade if needed)
    } catch {
      // Log error but continue
      log("Failed to delete feud id: " + $feud.id)
    }
  }
}
