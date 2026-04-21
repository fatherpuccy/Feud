// Cron task: permanently delete feuds whose delete_at timestamp has passed
// Run daily at 3 AM UTC
task "cron/purge_expired_feuds" {
  stack {
    var $now {
      value = "now"|to_timestamp
    }
  
    var $limit {
      value = 100
    }
  
    // Find feuds where delete_at is set and has passed
    db.query feud {
      where = $db.feud.delete_at != null && $db.feud.delete_at <= $now
      sort = {delete_at: "asc"}
      return = {type: "list", paging: {page: 1, per_page: $limit}}
    } as $expired_feuds
  
    var $deleted_count {
      value = 0
    }
  
    var $failed_ids {
      value = []
    }
  
    foreach ($expired_feuds) {
      each as $feud {
        try_catch {
          try {
            // Delete associated feud_player records first
            db.query feud_player {
              where = $db.feud_player.feud_id == $feud.id
              return = {type: "list"}
            } as $players
          
            foreach ($players) {
              each as $player {
                db.del feud_player {
                  field_name = "id"
                  field_value = $player.id
                }
              }
            }
          
            // Delete associated feud_entry records
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $feud.id
              return = {type: "list"}
            } as $entries
          
            foreach ($entries) {
              each as $entry {
                db.del feud_entry {
                  field_name = "id"
                  field_value = $entry.id
                }
              }
            }
          
            // Delete associated feud_attempt records
            db.query feud_attempt {
              where = $db.feud_attempt.feud_id == $feud.id
              return = {type: "list"}
            } as $attempts
          
            foreach ($attempts) {
              each as $attempt {
                db.del feud_attempt {
                  field_name = "id"
                  field_value = $attempt.id
                }
              }
            }
          
            // Delete associated feud_payment records
            db.query feud_payment {
              where = $db.feud_payment.feud_id == $feud.id
              return = {type: "list"}
            } as $payments
          
            foreach ($payments) {
              each as $payment {
                db.del feud_payment {
                  field_name = "id"
                  field_value = $payment.id
                }
              }
            }
          
            // Delete associated feud_comment records
            db.query feud_comment {
              where = $db.feud_comment.feud_id == $feud.id
              return = {type: "list"}
            } as $comments
          
            foreach ($comments) {
              each as $comment {
                db.del feud_comment {
                  field_name = "id"
                  field_value = $comment.id
                }
              }
            }
          
            // Delete associated referral records
            db.query referral {
              where = $db.referral.feud_id == $feud.id
              return = {type: "list"}
            } as $referrals
          
            foreach ($referrals) {
              each as $referral {
                db.del referral {
                  field_name = "id"
                  field_value = $referral.id
                }
              }
            }
          
            // Delete associated feud_dispute records
            db.query feud_dispute {
              where = $db.feud_dispute.feud_id == $feud.id
              return = {type: "list"}
            } as $disputes
          
            foreach ($disputes) {
              each as $dispute {
                db.del feud_dispute {
                  field_name = "id"
                  field_value = $dispute.id
                }
              }
            }
          
            // Delete associated feud_order records
            db.query feud_order {
              where = $db.feud_order.feud_id == $feud.id
              return = {type: "list"}
            } as $orders
          
            foreach ($orders) {
              each as $order {
                db.del feud_order {
                  field_name = "id"
                  field_value = $order.id
                }
              }
            }
          
            // Delete associated feud_payout records
            db.query feud_payout {
              where = $db.feud_payout.feud_id == $feud.id
              return = {type: "list"}
            } as $payouts
          
            foreach ($payouts) {
              each as $payout {
                db.del feud_payout {
                  field_name = "id"
                  field_value = $payout.id
                }
              }
            }
          
            // Delete associated winner records
            db.query winner {
              where = $db.winner.feud_id == $feud.id
              return = {type: "list"}
            } as $winners
          
            foreach ($winners) {
              each as $winner {
                db.del winner {
                  field_name = "id"
                  field_value = $winner.id
                }
              }
            }
          
            // Delete the feud itself
            db.del feud {
              field_name = "id"
              field_value = $feud.id
            }
          
            var.update $deleted_count {
              value = $deleted_count + 1
            }
          }
        
          catch {
            array.push $failed_ids {
              value = $feud.id
            }
          }
        }
      }
    }
  
    var $out {
      value = {
        ok        : true
        checked   : $expired_feuds|count
        deleted   : $deleted_count
        failed_ids: $failed_ids
        run_at    : $now
      }
    }
  }

  schedule = []
  guid = "hNEJ-MOe5vT6ZuhUB7w_eUoCl94"
}