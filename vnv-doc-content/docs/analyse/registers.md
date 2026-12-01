---
title: "Registers"
description: "Every register can stand on its own. A decision can also follow a question, a risk, a log, or an invoice or progress statement that is still drawn up. An action can also follow a question, a decision, a risk, or a log."
toc: true
weight: 127
---

# Registers

## Need

A register records something a stakeholder has to pick up: an action, a question, a risk, or a decision. Today it is created from the register form. It belongs to the project through `IS_REGISTER_FOR_PROJECT`. It does not point at the item that caused it, and it does not point at another register. `itemPath` is a text field. It is not a link.

### Primary use case
When a test execution fails, the verifier raises a question for the client, with the execution attached. The same question can be raised from a test case, a requirement, or a file. A later register documents what was decided or what was done. Closing a register closes it together with the registers associated with it.

A register always belongs to the project, and optionally has a relation with an item of type test case, test case execution, requirement or file.

## Domain

```mermaid
classDiagram
  class Project
  class Register {
    id
    token
    category
    status
    assignee
  }
  class Item {
    id
    token
  }

  Register --> "1" Project : IS_REGISTER_FOR_PROJECT
  Register --> "0..1" Item : IS_REGISTER_FOR
  Register --> "*" Register : FOLLOWS
```

`Item` is a test case execution, a test case, a requirement, or a file. `IS_REGISTER_FOR` runs from the register to the item it was created from. One register has at most one such edge, to an item of the same project.

`FOLLOWS` runs from the register that is created to the one it follows. The allowed pairs are documented in [On a register](#on-a-register). Following the relation of type `FOLLOWS`, and finally the relation of type `IS_REGISTER_FOR`, reaches the item. 

- `FOLLOWS` stays in the same project, does not form a cycle, and does not point at the register itself.
- It is possible for a register to have no `FOLLOWS` relation (as is the current behaviour).

The `id` is the unique node key. The token is assigned at creation, with prefix `REG`. The description is the event text the registers report shows. On a register that follows another, that text is what was decided or what was done. `assignee` names who picks it up. A `status` is one of the values of that `category`.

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

## Example

`TCAS2025-028-014` requires a double valve on the supply line. `TCEX2025-028-021` fails: two single valves were installed.

```mermaid
flowchart LR
  EX["TCEX2025-028-021<br/>Gefaald"]
  Q["REG2025-028-007<br/>vraag"]
  DEC["REG2025-028-008<br/>beslissing"]
  Q -->|IS_REGISTER_FOR| EX
  DEC -->|FOLLOWS| Q
```

`createVraag` creates the question. `createBeslissing` creates the decision and closes the question. `createActie` stays `open` until it is set to `dicht`, which closes the question. The execution stays `Gefaald`.

`REG2025-028-011` is a `factuur` in `opgemaakt`. `createBeslissing` follows it and closes it to `goedgekeurd`.

## Operations

Each create assigns a token, links the regiter to the project using the `IS_REGISTER_FOR_PROJECT` relation, sets `register_dt`, and runs in one transaction. Which type of register is allowed for a subject (project, item or other register) is documented in [Creation contexts](#creation-contexts).

`registersForItem` lists the registers created from one item, and the registers that follow those.

`registerContext` reads one register, the register it follows, and the registers that follow it. From a followed register it also returns that register's item.

```mermaid
flowchart LR
  Item
  Created["Register"]
  Follower["Register"]
  Created -->|IS_REGISTER_FOR| Item
  Follower -->|FOLLOWS| Created
```

`registersForItem` starts at the item and returns both registers. `registerContext` starts at either register and returns the other. The item is the node `IS_REGISTER_FOR` points at.

`registerCreations` takes the project, an item, or a register, and returns the buttons [Creation contexts](#creation-contexts) lists for that input.

## Creation contexts

`registerCreations` is called with a subject and returns the possible registers that can be created from that subject. A subject can be a project, an item, or a register. Each call returns different buttons used in the UI to determine which registers can be created from a certain subject.

### On the project

The register is created and only linked to the project trough a relation of type `IS_REGISTER_FOR_PROJECT`.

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

The item is a test case execution, a test case, a requirement, or a file. 

When creating a register from an item:
- an `IS_REGISTER_FOR_PROJECT` relation is created from the register to the current project.
- an `IS_REGISTER_FOR` relation is created from the register to the item.

These four buttons to create the appropriate registers are the same on every such item.

| Button | Register it creates |
|--------|---------------------|
| `createVraag` | `vraag`, `open` |
| `createActie` | `actie`, `open` |
| `createRisico` | `risico`, `open` |
| `createLog` | `log`, `afgehandeld` |

### On a register

Only a decision or an action can be created from another register. 

When creating a decision or action from another register:
- an `IS_REGISTER_FOR_PROJECT` relation is created from the register to the current project.
- an `FOLLOWS` relation is created from the new register to the register it is created from.

```mermaid
stateDiagram-v2
  direction LR
  state "factuur opgemaakt" as factuurOpgemaakt
  state "vorderstaat opgemaakt" as vorderstaatOpgemaakt

  beslissing --> vraag : FOLLOWS
  beslissing --> risico : FOLLOWS
  beslissing --> log : FOLLOWS
  beslissing --> factuurOpgemaakt : FOLLOWS
  beslissing --> vorderstaatOpgemaakt : FOLLOWS
  actie --> vraag : FOLLOWS
  actie --> beslissing : FOLLOWS
  actie --> risico : FOLLOWS
  actie --> log : FOLLOWS
```

The description records what was decided or what was done.

Closing a register closes the register and the registers reached by walking `FOLLOWS` in either direction. Each takes the closed status of its category. The item keeps its content.

| Category | Closed status |
|----------|----------------|
| `vraag`, `actie`, `risico` | `dicht` |
| `log` | `afgehandeld` |
| `beslissing` | `definitief` |
| `factuur`, `vorderstaat` | `goedgekeurd` |

- A decision is created already closed, so creating it closes the register it follows and the registers associated with that one. 
- An action stays `open` until its status is set to `dicht`, and that close then closes the registers associated with it.

No button is offered on an `actie`, on a `factuur` that is `goedgekeurd` or `betaald`, on a `vorderstaat` that is `goedgekeurd`, or on an `ongekend` register.

## Report

The registers report (`REP-REGISTERS`) keeps the columns it has, and adds the item the register is for and the register it follows.

| Column | What it shows |
|--------|----------------|
| Item | Token of the node `IS_REGISTER_FOR` points at. Empty when the register has no item. |
| Item name | Name of that item. Empty when the item has no name, or when the register has no item. |
| Item description | Description of that item. Empty when the item has no description, or when the register has no item. |
| Follows | Token of the register `FOLLOWS` points at. Empty when the register follows none. |
| Follows name | Name of that register. Empty when the register follows none. |
| Follows status | `status` of that register. Empty when the register follows none. |

The verification report and the validation report keep the columns they have. The row of a test case execution adds each register whose `IS_REGISTER_FOR` points at that execution.

| Column | What it shows |
|--------|----------------|
| Registers | Token of each such register. Empty when the execution has none. |
| Register name | Name of each of those registers, in the same order. Empty when the execution has none. |
| Register status | `status` of each of those registers, in the same order. Empty when the execution has none. |

## SharePoint

### The existing sync

The Registers list is a default list. **Create workspace** copies it from VNV to SharePoint, on the one project site.

- Each register is one row, matched by the node `id`. A missing row is created. An existing row is overwritten. The SharePoint row id is stored on the node. A later **Create workspace** adds and overwrites. A register deleted in VNV leaves its row.
- The row shows the category, the status, the description, the assignee, `itemPath`, the item the register is for, and the register it follows.
- A status written by closing a register shows on the next sync.
- Editing a row on the site does not start the sync and is not applied in VNV. The event bridge still only captures the event.

### The client on the site

The client uses a register web component on the project site. It calls the same operations as the Editor and does not write the Registers list.

//TODO: Describe the web component and its calls to VNV.

## User stories

### US-REG01 – Create a question from an item

**Issue:** [#194](https://github.com/infrasoftbe/vnv-platform/issues/194)

**As a** verifier
**I want** to create a question from a test case execution, a test case, a requirement, or a file
**so that** the client receives the finding with the item it comes from.

**Domain:** `createVraag`, `registersForItem`

**Mockup:** [Question](../../../static/mockups/registers/vraag.png)

**Acceptance criteria**

- `createVraag` creates a `vraag`, `open`. `IS_REGISTER_FOR` points at that item. The register creation form shows the item the register is created for: its token, its type, its name, its description, and, for an execution, its status.
- The item keeps its `id`, its token, its content, and its status, and lists the question.
- `createVraag` on a register, and on a node of another project, is refused.

---

### US-REG02 – A decision closes the question

**Issue:** [#197](https://github.com/infrasoftbe/vnv-platform/issues/197)

**As a** client
**I want** my decision to close the question it answers
**so that** the question closes together with the register that records what was decided or done.

**Domain:** `createBeslissing`, `createActie`

**Mockup:** [Decision](../../../static/mockups/registers/beslissing.png)

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` of type `question` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`, so the question becomes `dicht`.
- `createActie` on that question creates an `actie`, `open`. The description records what was done. The question stays `open`.
- Setting that action to `dicht` closes the action and the registers associated with it. The question becomes `dicht`.
- A `FOLLOWS` that would cycle is refused.
- `createBeslissing` with no register creates a `beslissing` on the project. It follows nothing and writes no other status.

---

### US-REG10 – Create an action from an item

**Issue:** [#200](https://github.com/infrasoftbe/vnv-platform/issues/200)

**As a** verifier
**I want** to create an action from a test case execution, a test case, a requirement, or a file
**so that** the client receives the actions taken with the item it comes from.

**Domain:** `createActie`, `registersForItem`

**Mockup:** [Action](../../../static/mockups/registers/actie.png)

**Acceptance criteria**

- `createActie` creates an `actie`, `open`. `IS_REGISTER_FOR` points at that item. The register creation form shows the item the register is created for: its token, its type, its name, and, for an execution, its status.
- The item keeps its `id`, its token, its content, and its status, and lists the action.
- `createActie` on an `actie`, a `factuur`, a `vorderstaat`, an `ongekend` register, and on a node of another project, is refused.

---

### US-REG11 – Create a risk from an item

**Issue:** [#203](https://github.com/infrasoftbe/vnv-platform/issues/203)

**As a** verifier
**I want** to create a risk from a test case execution, a test case, a requirement, or a file
**so that** the client receives the risk with the item it comes from.

**Domain:** `createRisico`, `registersForItem`

**Mockup:** [Risk](../../../static/mockups/registers/risico.png)

**Acceptance criteria**

- `createRisico` creates a `risico`, `open`. `IS_REGISTER_FOR` points at that item. The register creation form shows the item the register is created for: its token, its type, its name, and, for an execution, its status.
- The item keeps its `id`, its token, its content, and its status, and lists the risk.
- `createRisico` on a register, and on a node of another project, is refused.

---

### US-REG12 – A decision closes the risk

**Issue:** [#206](https://github.com/infrasoftbe/vnv-platform/issues/206)

**As a** client
**I want** my decision to close the risk it answers
**so that** the risk closes together with the register that records what was decided or done.

**Domain:** `createBeslissing`, `createActie`

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` of type `risk` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`, so the risk becomes `dicht`. The item keeps its content.
- `createActie` on that risk creates an `actie`, `open`. The description records what was done. The risk stays `open`.
- Setting that action to `dicht` closes the action and the registers associated with it. The risk becomes `dicht`.

---

### US-REG13 – Create a log from an item

**Issue:** [#208](https://github.com/infrasoftbe/vnv-platform/issues/208)

**As a** verifier
**I want** to create a log from a test case execution, a test case, a requirement, or a file
**so that** the client receives the entry with the item it comes from.

**Domain:** `createLog`, `registersForItem`

**Mockup:** [Log](../../../static/mockups/registers/log.png)

**Acceptance criteria**

- `createLog` creates a `log`, `afgehandeld`. `IS_REGISTER_FOR` points at that item. The register creation form shows the item the register is created for: its token, its type, its name, and, for an execution, its status.
- The item keeps its `id`, its token, its content, and its status, and lists the log.
- `createLog` on a register, and on a node of another project, is refused.

---

### US-REG14 – A decision follows the log

**Issue:** [#211](https://github.com/infrasoftbe/vnv-platform/issues/211)

**As a** client
**I want** my decision to follow the log it answers
**so that** what was decided is read together with the entry.

**Domain:** `createBeslissing`, `createActie`

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` of type `log` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`. The log stays `afgehandeld`.
- `createActie` on that log creates an `actie`, `open`. The description records what was done. The log stays `afgehandeld`.
- Setting that action to `dicht` closes the action and the registers associated with it. The log stays `afgehandeld`.

---

### US-REG15 – Create an invoice on the project

**Issue:** [#213](https://github.com/infrasoftbe/vnv-platform/issues/213)

**As a** client
**I want** to create an invoice on the project
**so that** it can be approved.

**Domain:** `createFactuur`

**Mockup:** [Invoice](../../../static/mockups/registers/factuur.png)

**Acceptance criteria**

- `createFactuur` creates a `factuur`, `opgemaakt`, `REG2025-028-011`. It follows nothing.
- `createFactuur` on an item, and on a register, is refused.

---

### US-REG16 – A decision closes the invoice

**Issue:** [#216](https://github.com/infrasoftbe/vnv-platform/issues/216)

**As a** client
**I want** my decision to close the invoice
**so that** the invoice closes together with the registers associated with it.

**Domain:** `createBeslissing`

**Mockup:** [Invoice](../../../static/mockups/registers/invoice.png)

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`, so the invoice becomes `goedgekeurd`.
- No action is offered.
- `createBeslissing` on a `factuur` that is `goedgekeurd` or `betaald` is refused.

---

### US-REG17 – Create a vorderstaat on the project

**Issue:** [#219](https://github.com/infrasoftbe/vnv-platform/issues/219)

**As a** client
**I want** to create a `vorderstaat` on the project
**so that** it can be approved.

**Domain:** `createVorderstaat`

**Mockup:** [Progress statement](../../../static/mockups/registers/vorderstaat.png)

**Acceptance criteria**

- `createVorderstaat` creates a `vorderstaat`, `opgemaakt`, `REGYYYY-XXX-XXX`. It follows nothing.
- `createVorderstaat` on an item, and on a register, is refused.

---

### US-REG18 – A decision closes the vorderstaat

**Issue:** [#222](https://github.com/infrasoftbe/vnv-platform/issues/222)

**As a** client
**I want** my decision to close the `vorderstaat`
**so that** the progress statement closes together with the registers associated with it.

**Domain:** `createBeslissing`

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`, so the progress statement becomes `goedgekeurd`.
- No action is offered.
- `createBeslissing` on a `vorderstaat` that is `goedgekeurd` is refused.

---

### US-REG19 – An action follows a decision

**Issue:** [#225](https://github.com/infrasoftbe/vnv-platform/issues/225)

**As a** client
**I want** to record what was done after a decision
**so that** the work stays open until it is done, and the decision stays closed.

**Domain:** `createActie`

**Acceptance criteria**

- `createActie` on `REGYYYY-XXX-XXX` of type `decision` creates an `actie`, `open`. The description records what was done. The decision stays `definitief`.
- Setting that action to `dicht` closes the action and the registers associated with it. The decision stays `definitief`.

---

### US-REG03 – Read the chain of registers of an item

**Issue:** [#227](https://github.com/infrasoftbe/vnv-platform/issues/227)

**As a** client
**I want** to open an item of any type and see the registers linked to it, and follow the token of the item
**so that** the deviation and the answer are one chain.

**Domain:** `registersForItem`, `registerContext`

**Mockup:** [Execution](../../../static/mockups/registers/chain-execution.png) · [Test case](../../../static/mockups/registers/chain-testcase.png) · [Requirement](../../../static/mockups/registers/chain-requirement.png) · [File](../../../static/mockups/registers/chain-file.png)

**Acceptance criteria**

- Opening a test case execution, a test case, a requirement, or a file shows the registers created from that item and the registers that follow those, ordered by creation date from old to new.
- Opening a register in that chain shows the other register.

---

### US-REG04 – The registers report shows the item and the followed register

**Issue:** [#230](https://github.com/infrasoftbe/vnv-platform/issues/230)

**As a** client
**I want** the registers report to show the item a register is for and the register it follows
**so that** a question can be read together with the item it was raised from, and a decision together with the question it answers.

**Domain:** the registers report

**Acceptance criteria**

- Each row keeps the columns the report already returns, and adds the item columns and the follows columns in [Report](#report).
- In the case a register follows multiple other registers, a comma-separated list is used in the column `follows`.
---

### US-REG05 – The verification and validation reports show the registers

**Issue:** [#232](https://github.com/infrasoftbe/vnv-platform/issues/232)

**As a** client
**I want** the verification report and the validation report to show the registers created from a test case execution
**so that** the failed execution and the question raised from it are on the same row.

**Domain:** the verification report, the validation report

**Acceptance criteria**

- Each execution row keeps the columns the report already returns, and adds the register columns in [Report](#report).
- An execution with no register created from it leaves those columns empty.

---

### US-REG06 – Buttons to create a register

**Issue:** [#234](https://github.com/infrasoftbe/vnv-platform/issues/234)

**As a** verifier
**I want** the buttons to create a register on the project, on an item, or on a register
**so that** each screen shows only the registers that subject allows.

**Domain:** `registerCreations`

**Mockup:** [Registers](../../../static/mockups/registers/project.png) · [Question](../../../static/mockups/registers/question.png) · [Invoice](../../../static/mockups/registers/invoice.png)

**Acceptance criteria**

- The project shows a button to create a `vraag`, a `beslissing`, an `actie`, a `risico`, a `log`, a `factuur`, and a `vorderstaat`. None of them follows another register.
- An item shows a button to create a `vraag`, a `beslissing`, an `actie`, a `risico`, and a `log`.
- Registers of type `vraag`, a `risico`, and `log` show a button to create a `beslissing` and a button to create an `actie`.
- A register of type `factuur` or`vorderstaat` in `opgemaakt` shows a button to create a `beslissing`. 
- A `beslissing` shows a button to create an `actie`.
- A register of type `actie`, `factuur` in `goedgekeurd` or `betaald`, `vorderstaat` in `goedgekeurd` or other registers show no button to create another register.
- A register the screen did not offer a button for is refused.

---

### US-REG07 – The existing sync writes the Registers list

**Issue:** [#237](https://github.com/infrasoftbe/vnv-platform/issues/237)

**As a** client
**I want** the project site to show the registers
**so that** a question raised on a failed execution is on the site.

**Domain:** the existing SharePoint sync

**Acceptance criteria**

- **Create workspace** creates a missing register row and overwrites an existing row, matched by the node `id`. The SharePoint row id is stored on the node.
- The row shows the category, the status, the description, the assignee, `itemPath`, the item it is for, and the register it follows.
- A status written by closing a register shows on the next sync.
- A register deleted in VNV leaves its row on the site.
- An edit of the SharePoint row does not start the sync and is not applied in VNV. The event bridge only captures the event.

---

### US-REG09 – The client reacts in the register web component

**Issue:** [#239](https://github.com/infrasoftbe/vnv-platform/issues/239)

TODO

# To Discuss
- Does another register approves the invoice or vorderstaat as described in [US-REG16 – A decision closes the invoice](#us-reg16--a-decision-closes-the-invoice) and [### US-REG18 – A decision closes the vorderstaat](#us-reg18--a-decision-closes-the-vorderstaat), or does one just change the stauts of the register? Or both? The approach using separate registers has the advantage of tracing who created the invoices, asked for approval, who approved, ... .

