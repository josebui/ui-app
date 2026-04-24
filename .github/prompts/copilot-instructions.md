# Project Guidelines

## UI MCP Usage

- This workspace contains a local MCP UI tool named `show_selection_widget` that renders inline structured input widgets in chat.
- This workspace also contains a local MCP tool named `show_mermaid_diagram` that renders Mermaid diagrams inline in chat.
- Prefer `show_selection_widget` proactively when the user should answer through bounded choices or short structured fields instead of free-form text.
- Prefer `show_mermaid_diagram` when a flow, state machine, sequence, class model, ER model, or chart would explain something faster than prose.
- Use the widget without waiting for the user to explicitly ask for UI when the task is one of: approval, triage, prioritization, picking a next step, selecting among a few options, or filling a small intake form.
- Use the diagram tool without waiting for an explicit UI request when the user is asking for architecture, workflow, dependency, lifecycle, or relationship explanation and Mermaid is a good fit.
- Do not use the widget for open-ended brainstorming, nuanced architecture discussion, or long explanations where plain text is the better medium.
- Do not use the diagram tool when the structure is trivial enough to explain in one or two sentences or when Mermaid would add noise instead of clarity.
- After rendering the widget, treat that as the end of the current turn.
- Do not call `submit_widget_response` manually in normal conversation flow; the widget client handles submission and next-turn handoff.

## Widget Schema Conventions

- Keep widget titles short and action-oriented.
- Keep descriptions concise and focused on what the user should decide.
- Default to compact dark minimal appearance unless the conversation clearly needs something else.
- Prefer `radio` for a single required choice, `checkbox-group` for a small set of independent toggles, and `textarea` only when short freeform input is actually needed.
- For clarification, exploratory, or preference-gathering widgets, include an escape hatch: an `Other` option, a short notes field, or both.
- Only omit freeform escape hatches when the answer space is genuinely exhaustive and strict bounded input is the point.
- When using an `Other` option, prefer wiring the notes field with `showWhen` so it only appears when relevant instead of always taking space.

## Interaction Model

- This repository uses a turn-based UI conversation model: render widget, stop, submit starts the next turn.
- When explaining or demonstrating this system, prefer showing the behavior through the widget itself if the explanation can be broken into structured choices.