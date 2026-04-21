// Feud is a web platform where users can purchase digital game passes for $6 to enter skill-based online games with specific start dates. Each game accommodates multiple players, with a portion of the total pass revenue contributing to a prize pool that is shared among the top-ranked winners.
workspace "Feud Backend" {
  acceptance = {ai_terms: false}
  preferences = {
    internal_docs    : false
    track_performance: true
    sql_names        : false
    sql_columns      : true
  }
}