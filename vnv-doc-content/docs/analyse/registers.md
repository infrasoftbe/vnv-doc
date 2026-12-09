---
title: "Registers"
description: "Every register can stand on its own. In the first version any register can follow any other register. Creating one does not change the status of the register it follows, unless the user chooses to close it."
toc: true
weight: 127
---

# Registers

## Need

A register records something a stakeholder has to pick up: an action, a question, a risk, or a decision. Today it is created from the register form. The project links it with `HAS_REGISTER`. The default Registers list links it through a list child: `HAS_CHILD` from the list to the list child, and `HAS_LINK` from the list child to the register. It does not point at the item that caused it, and it does not point at another register. `itemPath` is a text field. It is not a link. A register created on its own can be linked to an item or to another register afterwards.

### Primary use case
When a test execution fails, the verifier raises a question for the client, with the execution attached. The same question can be raised from a test case, a requirement, or a file. A later register documents what was decided or what was done. Creating that register does not change the status of the one it follows. The user chooses whether it closes that register. Closing an action can close the question it follows, when the user chooses that.

A register always belongs to the project, and optionally has a relation with an item of type test case, test case execution, requirement or file. It can also follow another register.

## Domain

```mermaid
classDiagram
  class Project
  class List
  class ListChild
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

  Project --> "*" Register : HAS_REGISTER
  List --> "*" ListChild : HAS_CHILD
  ListChild --> "1" Register : HAS_LINK
  Register --> "0..1" Item : IS_REGISTER_FOR
  Register --> "*" Register : FOLLOWS
```

`List` is the default Registers list. `HAS_REGISTER` runs from the project to the register. `HAS_CHILD` runs from that list to a list child. `HAS_LINK` runs from the list child to the register. Every register has these three relations.

`Item` is a test case execution, a test case, a requirement, or a file. `IS_REGISTER_FOR` runs from the register to the item. One register has at most one such edge, to an item of the same project. The edge is written when the register is created from the item, or when an existing register is linked to the item afterwards.

`FOLLOWS` runs from the register to the one it follows. In the first version any category can follow any category. The first version of `registerCreations` on a register returns every register-type button. Creating a register does not change the status of the register it follows. The user chooses whether to close that register, as documented in [On a register](#on-a-register). Following `FOLLOWS`, and finally `IS_REGISTER_FOR`, reaches the item. 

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

`createVraag` creates the question. `createBeslissing` creates the decision. The user can choose that the decision closes the question. `createActie` stays `open`. The user can choose that setting it to `dicht` closes the question. The execution stays `Gefaald`.

`REG2025-028-011` is a `factuur` in `opgemaakt`. `createBeslissing` follows it. The user can choose that the decision closes the invoice to `goedgekeurd`.

## Operations

Each create assigns a token, links the project to the register with `HAS_REGISTER`, places the register on the default Registers list with `HAS_CHILD` and `HAS_LINK`, sets `register_dt`, and runs in one transaction.

`linkRegister` links an existing register to an item or to another register. It does not create a register, and it does not change a status. Linking to an item writes `IS_REGISTER_FOR`. Linking to a register writes `FOLLOWS`.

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

The register is created and linked to the project and to the default Registers list.

- `HAS_REGISTER` runs from the project to the register.
- `HAS_CHILD` runs from the default Registers list to a new list child.
- `HAS_LINK` runs from that list child to the register.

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
- `HAS_REGISTER` runs from the current project to the register. The register is placed on the default Registers list with `HAS_CHILD` and `HAS_LINK`.
- an `IS_REGISTER_FOR` relation is created from the register to the item.

These four buttons to create the appropriate registers are the same on every such item.

| Button | Register it creates |
|--------|---------------------|
| `createVraag` | `vraag`, `open` |
| `createActie` | `actie`, `open` |
| `createRisico` | `risico`, `open` |
| `createLog` | `log`, `afgehandeld` |

### On a register

The first version can create any register category from any other register. `registerCreations` on a register returns every register-type button.

When creating a register from another register:
- `HAS_REGISTER` runs from the current project to the new register. The new register is placed on the default Registers list with `HAS_CHILD` and `HAS_LINK`.
- a `FOLLOWS` relation is created from the new register to the register it is created from.

| Button | Register it creates |
|--------|---------------------|
| `createVraag` | `vraag`, `open` |
| `createBeslissing` | `beslissing`, `definitief` |
| `createActie` | `actie`, `open` |
| `createRisico` | `risico`, `open` |
| `createLog` | `log`, `afgehandeld` |
| `createFactuur` | `factuur`, `opgemaakt` |
| `createVorderstaat` | `vorderstaat`, `opgemaakt` |

The description records what was decided or what was done.

Creating the register does not change the status of the register it follows. The user chooses whether that register is closed. The same choice is offered when an action is set to `dicht`. The item keeps its content.

| Category | Closed status |
|----------|----------------|
| `vraag`, `actie`, `risico` | `dicht` |
| `log` | `afgehandeld` |
| `beslissing` | `definitief` |
| `factuur`, `vorderstaat` | `goedgekeurd` |

- When the user chooses to close the followed register, that register takes the closed status of its category. A decision can close the question it follows. A decision can close an invoice in `opgemaakt` to `goedgekeurd`.
- When the user does not choose that, the followed register keeps its status. A decision is `definitief` and the question stays as it is.
- An action stays `open`. When the user sets it to `dicht`, the user chooses whether that close also closes the register the action follows. Closing the action can close the question. It does not close that question unless the user chooses it.
- A register that already has its closed status keeps that status.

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

## Import and export

Export writes the loaded project. The package is the workbook and the ZIP. It includes every register.

The registers linked to the project are rows on the sheet `#Itm#Registers`. `itemPath` stays a text field on that row. Import creates `HAS_REGISTER` from that row. It runs from the project to the register. `HAS_REGISTER` is not a row on `#Rel`.

The other relations are rows on `#Rel`.

- `HAS_CHILD` points from the default Registers list at the list child, and `HAS_LINK` points from that list child at the register.
- `IS_REGISTER_FOR` points at the item, when the register has one. The item is named by its token.
- `FOLLOWS` points at the register it follows, when it follows one. That register is named by its token.

Import reads the registers from `#Itm#Registers` and creates `HAS_REGISTER` for each of them if the register or relation doesn't exist yet. It reads the other relations from `#Rel` and restores them on the tokens in that project.

- When the package token is the project already open, import merges into that project.
- When the package token is another project, the import is that project.

A token that `Token.isValid` accepts is kept. A token that fails is replaced by `createAvailableToken`, and the relations use the replacement. A register token that is already in the project is not created again, and no second `HAS_REGISTER` is created. A relation with the same from token, relation type, and to token is not created again. The register keeps the category, the status, the description, and the assignee from the package. The item keeps its content.

A `FOLLOWS` that would cycle, point at the register itself, or point at a register that is not in the project is refused. An `IS_REGISTER_FOR` to a node of another project, or to a node that is not a test case execution, a test case, a requirement, or a file, is refused.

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
- `createVraag` on a node of another project is refused.

---

### US-REG02 – The user chooses whether a decision closes the question

**Issue:** [#197](https://github.com/infrasoftbe/vnv-platform/issues/197)

**As a** client
**I want** to choose whether my decision closes the question it answers
**so that** the question closes only when I decide that it does.

**Domain:** `createBeslissing`, `createActie`

**Mockup:** [Decision](../../../static/mockups/registers/beslissing.png)

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` of type `question` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`. The question stays `open` unless the user chooses to close it. When the user chooses that, the question becomes `dicht`.
- `createActie` on that question creates an `actie`, `open`. The description records what was done. The question stays `open`.
- Setting that action to `dicht` closes the action. The question stays `open` unless the user chooses to close it as well. When the user chooses that, the question becomes `dicht`.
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
- `createActie` on a node of another project is refused.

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
- `createRisico` on a node of another project is refused.

---

### US-REG12 – The user chooses whether a decision closes the risk

**Issue:** [#206](https://github.com/infrasoftbe/vnv-platform/issues/206)

**As a** client
**I want** to choose whether my decision closes the risk it answers
**so that** the risk closes only when I decide that it does.

**Domain:** `createBeslissing`, `createActie`

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` of type `risk` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`. The risk stays `open` unless the user chooses to close it. When the user chooses that, the risk becomes `dicht`. The item keeps its content.
- `createActie` on that risk creates an `actie`, `open`. The description records what was done. The risk stays `open`.
- Setting that action to `dicht` closes the action. The risk stays `open` unless the user chooses to close it as well. When the user chooses that, the risk becomes `dicht`.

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
- `createLog` on a node of another project is refused.

---

### US-REG14 – A decision follows the log

**Issue:** [#211](https://github.com/infrasoftbe/vnv-platform/issues/211)

**As a** client
**I want** my decision to follow the log it answers
**so that** what was decided is read together with the entry.

**Domain:** `createBeslissing`, `createActie`

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` of type `log` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`. The log stays `afgehandeld`. Creating the decision does not change it.
- `createActie` on that log creates an `actie`, `open`. The description records what was done. The log stays `afgehandeld`.
- Setting that action to `dicht` closes the action. The log stays `afgehandeld`.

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
- `createFactuur` on an item is refused. In the first version `createFactuur` on a register is allowed.

---

### US-REG16 – The user chooses whether a decision closes the invoice

**Issue:** [#216](https://github.com/infrasoftbe/vnv-platform/issues/216)

**As a** client
**I want** to choose whether my decision closes the invoice
**so that** the invoice closes only when I decide that it does.

**Domain:** `createBeslissing`

**Mockup:** [Invoice](../../../static/mockups/registers/invoice.png)

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`. The invoice stays `opgemaakt` unless the user chooses to close it. When the user chooses that, the invoice becomes `goedgekeurd`.
- The first version also offers the other register-type buttons on that invoice.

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
- `createVorderstaat` on an item is refused. In the first version `createVorderstaat` on a register is allowed.

---

### US-REG18 – The user chooses whether a decision closes the vorderstaat

**Issue:** [#222](https://github.com/infrasoftbe/vnv-platform/issues/222)

**As a** client
**I want** to choose whether my decision closes the `vorderstaat`
**so that** the progress statement closes only when I decide that it does.

**Domain:** `createBeslissing`

**Acceptance criteria**

- `createBeslissing` on `REGYYYY-XXX-XXX` creates `REGYYYY-ZZZ-ZZZ`. The description records what was decided. The decision is `definitief`. The progress statement stays `opgemaakt` unless the user chooses to close it. When the user chooses that, the progress statement becomes `goedgekeurd`.
- The first version also offers the other register-type buttons on that progress statement.

---

### US-REG19 – An action follows a decision

**Issue:** [#225](https://github.com/infrasoftbe/vnv-platform/issues/225)

**As a** client
**I want** to record what was done after a decision
**so that** the work stays open until it is done, and the decision stays closed.

**Domain:** `createActie`

**Acceptance criteria**

- `createActie` on `REGYYYY-XXX-XXX` of type `decision` creates an `actie`, `open`. The description records what was done. The decision stays `definitief`. Creating the action does not change it.
- Setting that action to `dicht` closes the action. The decision stays `definitief`.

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
**so that** the project and an item show only the registers that subject allows, and a register shows every register type in the first version.

**Domain:** `registerCreations`

**Mockup:** [Registers](../../../static/mockups/registers/project.png) · [Question](../../../static/mockups/registers/question.png) · [Invoice](../../../static/mockups/registers/invoice.png)

**Acceptance criteria**

- The project shows a button to create a `vraag`, a `beslissing`, an `actie`, a `risico`, a `log`, a `factuur`, and a `vorderstaat`. None of them follows another register.
- An item shows a button to create a `vraag`, a `beslissing`, an `actie`, a `risico`, and a `log`.
- The first version of `registerCreations` on a register returns every register-type button: a `vraag`, a `beslissing`, an `actie`, a `risico`, a `log`, a `factuur`, and a `vorderstaat`. Any category can be created from any category.
- A register the screen did not offer a button for is refused.

---

### US-REG22 – Link a register afterwards

**As a** verifier
**I want** to link an existing register to an item or to another register
**so that** a register created on the project can later be attached to the item it concerns, or follow a register that already exists.

**Domain:** `linkRegister`

**Acceptance criteria**

- Linking a register to an item creates `IS_REGISTER_FOR` from the register to that item. The item is a test case execution, a test case, a requirement, or a file, in the same project. The register keeps its category and its status.
- One register has at most one `IS_REGISTER_FOR`. A second item is refused.
- Linking a register to another register creates `FOLLOWS` from this register to that one. The other register is in the same project. A link to itself, or a link that would cycle, is refused.
- The link does not change the status of either register.
- `HAS_REGISTER`, `HAS_CHILD`, and `HAS_LINK` stay as they are.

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

---

### US-REG20 – Export writes the chain

**As a** verifier
**I want** the export to write each register on `#Itm#Registers`, and `HAS_CHILD`, `HAS_LINK`, `IS_REGISTER_FOR`, and `FOLLOWS` on `#Rel`
**so that** the chain is exported with the project.

**Domain:** export

**Acceptance criteria**

- Every register linked to the project is a row on `#Itm#Registers`, with its category, status, description, and assignee.
- `HAS_REGISTER` is not a row on `#Rel`. Import creates it from the `#Itm#Registers` row. It runs from the project to the register.
- `HAS_CHILD`, `HAS_LINK`, `IS_REGISTER_FOR`, and `FOLLOWS` are rows on `#Rel`.
- A register that is on the default Registers list has `HAS_CHILD` and `HAS_LINK` on `#Rel`.
- A register that is for an item has `IS_REGISTER_FOR` pointing at that item's token in `#Rel`.
- A register that follows another has `FOLLOWS` pointing at that register's token in `#Rel`.
- `itemPath` stays a text field on the `#Itm#Registers` row.
- A register with no item and no followed register is in the package. It follows nothing and has no item.

---

### US-REG21 – Import restores the chain

**As a** verifier
**I want** a restore to write the registers and their relations back as they were
**so that** the imported project shows the same chain.

**Domain:** import

**Acceptance criteria**

- Import reads the registers from `#Itm#Registers` and creates `HAS_REGISTER` for each new register. It runs from the project to the register. It writes every register into that project, with the category, status, description, and assignee from the package.
- A register token that `Token.isValid` accepts is kept. A token that fails is replaced by `createAvailableToken`. The relations use the replacement.
- A register token that is already in the project is not created again. The existing register stays, and no second `HAS_REGISTER` is created.
- `HAS_CHILD`, `HAS_LINK`, `IS_REGISTER_FOR`, and `FOLLOWS` are restored from `#Rel`. `IS_REGISTER_FOR` points at the imported item's token. `FOLLOWS` points at the imported register's token.
- A relation with the same from token, relation type, and to token is not created again. The existing relation stays.
- The register keeps the status from the package. The item keeps its content and its status.
- A `FOLLOWS` that would cycle, point at the register itself, or point at a register that is not in the project is refused.
- An `IS_REGISTER_FOR` to a node of another project, or to a node that is not a test case execution, a test case, a requirement, or a file, is refused.
- A register with no item and no followed register is imported on the project. It follows nothing and has no item.

# To Discuss
- Impact on test assistant Dirk.
