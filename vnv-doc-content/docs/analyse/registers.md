---
title: "Registers"
description: "Every register can stand on its own. A decision can also follow a question, a risk, a log, or an invoice or progress statement that is still drawn up. An action can also follow a question, a decision, a risk, or a log."
toc: true
weight: 127
---

# Registers

## Need

A register records something the client has to pick up: an action, a question, a risk, or a decision. Today it is created from the register form. It belongs to the project through `IS_REGISTER_FOR_PROJECT`. It does not point at the item that caused it, and it does not point at another register. `itemPath` is a text field. It is not a link.

### Primary use case
When a test execution fails, the verifier raises a question for the client, with the execution attached. The client allows it or refuses it. That answer is a decision, and the decision closes the question. The same question can be raised from a test case, a requirement, or a file. A decision can also follow an invoice that is still drawn up, and approving it sets the invoice to `goedgekeurd`.

A register belongs to the project. An iteration does not contain it. See [Iterations](iterations.md).

## Domain

```mermaid
classDiagram
  class Project
  class Register {
    id
    token
    category
    status
    outcome
  }
  class Item {
    id
    token
  }

  Register --> "1" Project : IS_REGISTER_FOR_PROJECT
  Register --> "0..1" Item : IS_REGISTER_FOR
  Register --> "*" Register : FOLLOWS
```

`Item` is a test case execution, a test case, a requirement, or a file. `IS_REGISTER_FOR` runs from the register to the item it was created from. One register has at most one such edge.

`FOLLOWS` runs from the register that refers to the register it refers to. Every register can stand with no `FOLLOWS`. A `beslissing` can also follow a `vraag`, a `risico`, a `log`, a `factuur` in `opgemaakt`, or a `vorderstaat` in `opgemaakt`. An `actie` can also follow a `vraag`, a `beslissing`, a `risico`, or a `log`. Walking `FOLLOWS`, then `IS_REGISTER_FOR`, reaches the item.

The `id` is the unique node key. The token is assigned at creation, with prefix `REG`. `outcome` is recorded on a `beslissing` that follows a register, and absent when the `beslissing` stands on its own. The description is the event text the registers report shows.

| Category | Meaning | Status |
|----------|---------|--------|
| `actie` | An action to undertake | `open`, `dicht`, `te laat` |
| `beslissing` | The effective decision | `definitief` |
| `vraag` | A question | `open`, `dicht`, `te laat` |
| `risico` | A risk | `open`, `dicht` |
| `log` | A log entry | `afgehandeld` |
| `vorderstaat` | A progress statement | `opgemaakt`, `goedgekeurd` |
| `factuur` | An invoice entry | `opgemaakt`, `goedgekeurd`, `betaald` |
| `ongekend` | No business operation | — |

Which register may be created from which subject, and which statuses that writes, is [Creations](#creations).

## Example

A test case requires a double valve on the supply line. The execution fails: two single valves were installed. The client has to allow that or refuse it.

```mermaid
flowchart LR
  EX["TCEX2025-028-021<br/>Gefaald"]
  Q["REG2025-028-007<br/>vraag"]
  DEC["REG2025-028-008<br/>beslissing"]
  Q -->|IS_REGISTER_FOR| EX
  DEC -->|FOLLOWS| Q
```

`TCAS2025-028-014` is the test case. `createVraag` on the execution creates the question. `createBeslissing` creates the decision and sets the question to `dicht`. The execution keeps `Gefaald`. Opening the execution shows the question and the decision. Opening the decision shows the question and, through it, the execution.

An invoice is decided directly. `REG2025-028-011` is a `factuur` in `opgemaakt`. `createBeslissing` with `goedgekeurd` creates `REG2025-028-013`, which follows the invoice, and sets the invoice to `goedgekeurd`.

## Operations

Each create assigns a token, writes `IS_REGISTER_FOR_PROJECT`, sets `register_dt`, and runs in one transaction. The statuses it writes are the [Creations](#creations) row. A call that row does not list is refused.

| Operation | Effect |
|-----------|--------|
| `createVraag` | Creates a `vraag`, `open`. On the project, or `IS_REGISTER_FOR` an item. |
| `createBeslissing` | Creates a `beslissing`, `definitief`. On the project, or `FOLLOWS` a register in [Creations](#creations). |
| `createActie` | Creates an `actie`, `open`. On the project, `IS_REGISTER_FOR` an item, or `FOLLOWS` a register in [Creations](#creations). |
| `createRisico` | Creates a `risico`, `open`. On the project, or `IS_REGISTER_FOR` an item. |
| `createLog` | Creates a `log`, `afgehandeld`. On the project, or `IS_REGISTER_FOR` an item. |
| `createFactuur` | Creates a `factuur`, `opgemaakt`, on the project. |
| `createVorderstaat` | Creates a `vorderstaat`, `opgemaakt`, on the project. |

An item in a closed iteration is accepted. The new register points at the `id` the item already has. A test execution stays on the test case `id` it was created against, as in [Iterations](iterations.md).

## Reads

`registersForItem` lists the registers created from one item, and the registers that follow those.

`registerContext` reads one register. It returns the item that register is for, the register it follows, and the registers that follow it. From a followed register it also returns that register's item.

`registerCreations` takes one input: the project, an item, or a register.

The output is the creates that input allows. Each entry names the operation, the category of the new register, and the status it opens with. When the input is a register and the create is a decision that follows it, the entry also lists the outcomes, and for each outcome the status written on that register. An entry has no outcomes when the new register stands on its own, and when the create is an action that follows the input.

The UI needs this output to know which actions can be created from another register. It shows one button for each entry. A create the output does not list is refused.

## Creations

`registerCreations` is called with the project, with an item, or with a register. The three calls return different buttons.

### On the project

No item and no register is open. Every register can be created here, and none of them follows another register. Creating one writes no status on any other register.

| Button | Register it creates |
|--------|---------------------|
| `createVraag` | `vraag`, `open` |
| `createBeslissing` | `beslissing`, `definitief` |
| `createActie` | `actie`, `open` |
| `createRisico` | `risico`, `open` |
| `createLog` | `log`, `afgehandeld` |
| `createFactuur` | `factuur`, `opgemaakt` |
| `createVorderstaat` | `vorderstaat`, `opgemaakt` |

### On an item

The item is a test case execution, a test case, a requirement, or a file. The new register points at the item with `IS_REGISTER_FOR`. The item keeps its content. These four buttons are the same on every such item.

| Button | Register it creates |
|--------|---------------------|
| `createVraag` | `vraag`, `open` |
| `createActie` | `actie`, `open` |
| `createRisico` | `risico`, `open` |
| `createLog` | `log`, `afgehandeld` |

### On a register

Only a decision or an action can be created from another register. The new register `FOLLOWS` the one that is open.

A **decision** is offered on a question, a risk, or a log, in any of their statuses, and on an invoice or a progress statement while it is `opgemaakt`. The decision is `definitief`. It requires an outcome, and that outcome is written in the same transaction.

| The open register | Outcome | What the outcome writes |
|-------------------|---------|-------------------------|
| A question | `allowed` or `refused` | The question becomes `dicht`. The item it is for keeps its content. |
| A risk | `allowed` or `refused` | The risk becomes `dicht`. |
| A log | `allowed` or `refused` | The log keeps `afgehandeld`. |
| An invoice, `opgemaakt` | `goedgekeurd` | The invoice becomes `goedgekeurd`. |
| An invoice, `opgemaakt` | `refused` | The invoice keeps `opgemaakt`. |
| A progress statement, `opgemaakt` | `goedgekeurd` | The progress statement becomes `goedgekeurd`. |
| A progress statement, `opgemaakt` | `refused` | The progress statement keeps `opgemaakt`. |

An **action** is offered on a question, a decision, a risk, or a log. The action is `open`. The register it follows keeps its status.

No button is offered on an action, on an invoice that is `goedgekeurd` or `betaald`, on a progress statement that is `goedgekeurd`, or on an `ongekend` register.

## Invariants

- A register has exactly one `IS_REGISTER_FOR_PROJECT`.
- A register has at most one `IS_REGISTER_FOR`, to an item of the same project.
- `FOLLOWS` runs between two registers of the same project, does not form a cycle, and does not point at the register itself.
- A given `status` is one of the values of that `category`.
- A register has no `CONTAINS` from an iteration.

## Report

The registers report (`REP-REGISTERS`) keeps the columns it has, and adds the link to the item and the test case execution reached from that link.

| Column | What it shows |
|--------|----------------|
| Item | Token of the node `IS_REGISTER_FOR` points at. Empty when the register has no item. |
| Test case execution | That token when the node is a test case execution. Otherwise each test case execution reached by walking `FOLLOWS` and then `IS_REGISTER_FOR`. |
| Execution status | `status` of that execution. `Gefaald`, `Gepasseerd`, or `Niet uitgevoerd`. |

In the valve example, `REG2025-028-007` and `REG2025-028-008` both show `TCEX2025-028-021` and `Gefaald`.

## User stories

### US-REG01 – Create a question from an item {#us-reg01}

**As a** verifier
**I want** to create a question from a test case execution, a test case, a requirement, or a file
**so that** the client receives the finding with the item it comes from.

**Domain:** `createVraag`, `registersForItem`

**Acceptance criteria**

- `createVraag` creates the question in [Creations](#creations) for that item, and the form shows the item's token, name, and, for an execution, its status.
- The item keeps its `id`, its token, and its content, and lists the question.
- A subject on which [Creations](#creations) does not list `createVraag`, and a node of another project, is refused.

---

### US-REG02 – A failed execution is raised for the client {#us-reg02}

**As a** verifier
**I want** a failed test execution to become a question the client can pick up
**so that** a deviation such as two single valves in place of a double valve waits on a client decision.

**Domain:** `createVraag`

**Acceptance criteria**

- On `TCEX2025-028-021` (`Gefaald`), `createVraag` creates `REG2025-028-007`. The description records that two single valves were installed where `TCAS2025-028-014` requires a double valve.
- The execution keeps `Gefaald`. An execution in a closed iteration accepts the same question, and the edge points at that execution's `id`.

---

### US-REG03 – A decision closes the question {#us-reg03}

**As a** client
**I want** my decision to close the question it answers
**so that** an allowed or a refused deviation is no longer waiting.

**Domain:** `createBeslissing`

**Acceptance criteria**

- `createBeslissing` on `REG2025-028-007` creates `REG2025-028-008` and writes the `vraag` row of [Creations](#creations), in one transaction.
- A `beslissing` that follows a register without an outcome is refused. A `FOLLOWS` that would cycle is refused.
- `createBeslissing` with no register creates a `beslissing` on the project. It has no `FOLLOWS` and no `outcome`, and it writes no other status.

---

### US-REG04 – Read the chain {#us-reg04}

**As a** client
**I want** to open the failed execution and see the question and the decision, and to open the decision and see the execution
**so that** the deviation and the answer are one chain.

**Domain:** `registersForItem`, `registerContext`

**Acceptance criteria**

- `registersForItem` on the execution returns the question and the decision.
- `registerContext` on the decision returns the question and the execution. On the question, it returns the execution and the decision.
- A `log` with no item and no `FOLLOWS` returns empty for both.

---

### US-REG05 – The registers report shows the execution {#us-reg05}

**As a** client
**I want** the registers report to show the test case execution a register comes from
**so that** a decision can be read together with the failed execution.

**Domain:** the registers report

**Acceptance criteria**

- Each row keeps the columns the report already returns, and adds the columns in [Report](#report).
- `REG2025-028-007` and `REG2025-028-008` show `TCEX2025-028-021` and `Gefaald`.
- A register with no item and no followed register leaves the execution columns empty.

---

### US-REG06 – Approving an invoice closes the question {#us-reg06}

**As a** client
**I want** approving an invoice to close the question that asked for that approval
**so that** the invoice and the question show the same answer.

**Domain:** `createFactuur`, `createBeslissing`

**Acceptance criteria**

- `createFactuur` creates `REG2025-028-011`. `createBeslissing` on that invoice writes the `factuur` rows of [Creations](#creations) in one transaction.
- Outcome `goedgekeurd` sets the invoice to `goedgekeurd`. Outcome `refused` leaves it `opgemaakt`.

---

### US-REG07 – Buttons come from the backend {#us-reg07}

**As a** verifier
**I want** the creation buttons on an item or a register to be the ones the backend returns
**so that** the screen offers no create the catalogue refuses.

**Domain:** `registerCreations`

**Acceptance criteria**

- Opening an item or a register calls `registerCreations`, and the screen shows one button per returned row.
- A call with no subject returns every create, each with no `FOLLOWS`. A test case execution returns `createVraag`, `createActie`, `createRisico`, and `createLog`.
- A `vraag`, a `risico`, and a `log` return `createBeslissing` and `createActie`. A `factuur` or `vorderstaat` in `opgemaakt` returns `createBeslissing`. A `beslissing` returns `createActie`.
- An `actie`, a `factuur` in `goedgekeurd` or `betaald`, and a `vorderstaat` in `goedgekeurd` return an empty list. A create the list did not return is refused.
