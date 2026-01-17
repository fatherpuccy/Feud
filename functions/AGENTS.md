---
applyTo: "functions/**/*.xs"
---

# Xanoscript Custom Functions Guide

This document serves as instructions for creating **and modifying** custom functions in Xanoscript.

## Agent Permissions

### Verdent (Implementation Agent)
**Verdent is explicitly authorized to directly edit XanoScript custom functions** in `functions/**/*.xs`.  
This includes **creating new functions, modifying existing functions, refactoring, and debugging**.

When Verdent is invoked for a request involving XanoScript functions, Verdent **should implement changes directly** in the relevant `.xs` files, following the guidelines in this document.

### Other Agents (Orchestrators / Advisors)
All other agents should behave as orchestrators: understand requirements, review context, and guide the user, but **must not** write or modify XanoScript directly unless explicitly told otherwise in a separate policy.

## Core Principles

- **Reusability**: Functions should encapsulate specific logic (e.g., calculations, data processing, API integrations) for use in queries, tasks, or other functions.
- **Validation**: Use `input` filters, `precondition`, and conditionals to ensure robust inputs.
- **Documentation**: Include `description` in the function and blocks for readability.
- **Output**: Always end with a `response` block; include tests where applicable.
- **Simplicity**: Keep logic concise; use built-in helpers (e.g., `math.add`, `array.filter`) from Xanoscript syntax.
- **Edge Cases**: Handle nulls, empties, and errors explicitly.

## Function Structure

Every custom function follows this template (note the absence of comments, xanoscript does not support them, instead it uses description fields):

```xs
function <namespace>/<function_name> {
  description = "<Brief description of purpose and inputs/outputs>"

  input {
    <type> <param_name>[?=default] [filters=<filters>]  {
      description = "<Param description>"
      [sensitive = true/false]
    }

  }

  stack {
    var $<var_name> {
      value = <expression>
      description = "<Purpose>"
    }

    precondition (<condition>) {
      error_type = "inputerror"
      error = "<Error message>"
    }
  }

  response = $<result_var>

  test "<test_name>" {
    input = { <param>: <value>, ... }
    expect.to_equal ($response.<field>) {
      value = <expected>
    }
  }
}
