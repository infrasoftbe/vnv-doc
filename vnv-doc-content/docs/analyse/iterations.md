---
title: "Iterations"
description: "A project starts in iteration 1. From iteration 2 the user chooses which requirements, test cases, files, structures, and lists are taken forward. The closed iteration keeps those items. The open iteration receives a new node, new id, whose token is the stem, @, and the sequence. A later copy replaces the suffix."
toc: true
weight: 125
---

# Iterations

## Need

During a V&V iteration, changes to requirements, test cases, files, structures, and lists result in an overwrite of those items. However, over multiple iterations, requirements, test cases, files and structures can change and evolve.

Since an iteration has to stay explainable after it's closed (it should be clear what was reviewed, tested, ...), it needs to be known what that requirement, test case, file, structure or list was at the time of the review, test, ... . A closed iteration is therefore read-only. A correction is an update on the new node in the open iteration.

So there is a need to make a distinction between overwrite operations and iteration operations.

The next iteration does not always continue with all items of the previous round. A file can be left behind, and a structure or a list can be copied forward or left in the closed round. A requirement can drop out when no carried test case covers it. A test case that is kept brings each requirement it covers, even when that requirement was not added. The person builds that set in the editor, with Add to next iteration on the current search and selection. Opening the next iteration carries that set.

Project creation results in the automatic creation of the first iteration. Projects that already exist need a migration to create that first iteration.

## Behaviour

| Moment | What happens |
|--------|----------------|
| Project is created | Iteration 1 is created with it and is open. There is nothing to choose. |
| Work inside the open iteration | The operation for that type replaces its own content. Same `id`, same token. A structure or list edit replaces that stack in place, children included. |
| Iteration 2, 3, … is opened | The next iteration takes the requirements, test cases, files, structures, and lists the user added to its input. |
| That choice is confirmed | Each chosen item stays in the closed iteration, same `id`, same token, same edges. The open iteration receives a new node: new `id`, the stem, `@`, and the sequence of the new iteration, content copied from the item. A later copy uses that same stem and replaces the suffix. `SUPERSEDES` points at the copied node. A chosen structure or list is copied with its children. Items that were not chosen stay in the closed iteration, with no new node. |
| Work in the new iteration | Changes update the new node. Its token stays. The node in the closed iteration stays as it was. |

## Domain

```mermaid
classDiagram
  class Project
  class Iteration {
    sequence
    status
  }
  class Requirement {
    id
    token
  }
  class TestCase {
    id
    token
  }
  class File {
    id
    token
    contentDigest
  }
  class Structure {
    id
    token
  }
  class List {
    id
    token
  }

  Project "1" --> "*" Iteration : HAS_ITERATION
  Iteration "1" --> "*" Requirement : CONTAINS
  Iteration "1" --> "*" TestCase : CONTAINS
  Iteration "1" --> "*" File : CONTAINS
  Iteration "1" --> "*" Structure : CONTAINS
  Iteration "1" --> "*" List : CONTAINS
  Requirement --> "0..1" Requirement : SUPERSEDES
  TestCase --> "0..1" TestCase : SUPERSEDES
  File --> "0..1" File : SUPERSEDES
  Structure --> "0..1" Structure : SUPERSEDES
  List --> "0..1" List : SUPERSEDES
```

`status` is `open` or `closed`. `sequence` starts at 1 and is shown in the UI to identify the iteration.

The `id` is the unique node key. A token is one node. The stem is the token the create operation assigns for that requirement, test case, file, structure, or list. The UI shows the stem to identify the item. A node that has not been carried keeps that token. This includes every node contained by iteration 1.

When `openNextIteration` copies a node, the new token is the stem, `@`, and the sequence of the iteration the node is copied into. `REQ2025-028-001` copied into iteration 2 is `REQ2025-028-001@2`. A later copy uses the same stem, so the iteration 3 node is `REQ2025-028-001@3`. The frozen node keeps the token it had. A child is copied the same way: its own token, then `@` and that sequence.

```mermaid
flowchart LR
  A["Iteration 1, closed<br/>REQ2025-028-001"]
  B["Iteration 2, closed<br/>REQ2025-028-001@2"]
  C["Iteration 3, open<br/>REQ2025-028-001@3"]
  C -->|SUPERSEDES| B
  B -->|SUPERSEDES| A
```

`SUPERSEDES` runs from the new node to the node it was copied from. Walking it reaches the earlier nodes of that stem. A stack has that link on its root and on each copied child.

A structure or a list is a stack. `CONTAINS` points at the root. Children belong through `HAS_CHILD`, and a child points at an item through `HAS_LINK`. The position is the `child` property.

## Operations

| Operation | Effect |
|-----------|--------|
| `createProject` | Creates the project and iteration 1, `sequence` 1, `open`. |
| `ensureFirstIteration` | Migration. For a project that has no iteration, creates iteration 1 and contains every existing requirement, test case, file, structure, and list. Copies no node. A project that already has an iteration is left as it is. |
| `createRequirement` | Creates a requirement in the open iteration. Assigns its token. `HAS_REQUIREMENT` from the project. `CONTAINS` from the iteration. |
| `createTestCase` | Creates a test case in the open iteration, for a requirement that the same iteration contains. Assigns its token. Writes both directions of `IS_TEST_CASE_FOR_REQUIREMENT` / `IS_REQUIREMENT_FOR_TEST_CASE`. |
| `createFile` | Creates a file in the open iteration. Assigns its token. Stores the blob and sets `contentDigest`. `HAS_FILE` from the project. When the file is placed in a dossier structure, `HAS_LINK` from that `structure_child` in a structure of the same iteration. |
| `createStructure` | Creates a structure in the open iteration. Assigns its token. Children created with it are connected trough `HAS_CHILD`. |
| `createList` | Creates a list in the open iteration. Assigns its token. Entries created are connected trough through `HAS_CHILD`. |
| `updateRequirement` | Replaces the requirement's `meta`. |
| `updateTestCase` | Replaces the test case's `meta`. |
| `updateFile` | Stores a new set of bytes and points this file at them. See [File bytes](#file-bytes) and [SharePoint](#sharepoint). |
| `updateStructure` | Adds, renames, moves, removes, or relinks a `structure_child`, or replaces the structure's name or `meta`. |
| `updateList` | Replaces the list's name, `meta`, or entries. |
| `addToNextIteration` | Adds the selected nodes of the open iteration to the input of the next iteration. A test case also adds each requirement it covers. A list a test run or a report reaches is refused. Refused when the iteration is closed. |
| `openNextIteration` | Closes the open iteration, creates the next one, and copies each item in that input as in [Invariants](#invariants). Items that are not in the input stay in the closed iteration with no new node. The SharePoint site follows the open iteration, as in [SharePoint](#sharepoint). One transaction, or an eventually consistent completion of that same whole. |
| `reviveItem` | Takes a requirement, test case, file, structure, or list that was left in a closed iteration into the open iteration. The closed iteration stays closed. The new node takes the stem, `@`, and the sequence of the open iteration. `SUPERSEDES` points at the frozen node. The frozen token stays. |
| `iterationContents` | Reads the requirements, test cases, files, structures, and lists one iteration contains. A closed iteration returns the nodes that stayed there, under the tokens they kept. The open iteration returns the nodes it contains, under their own tokens. A structure or list is read with its children. |
| `workingSet` | Reads `iterationContents` of the open iteration. This is the list the editor edits. |

Each update keeps the node’s `id`, token, and iteration, and is refused when that iteration is closed.

An empty input is allowed for `openNextIteration`.

Until `openNextIteration` has finished, the project still has the previous iteration open and no new iteration. When it has finished, that iteration is closed, the next one is open, and every item in the input has its new node. A carried test case also brings each requirement it covers. A run that stops short removes what it started, so no half iteration is left. 

## Invariants

- A project has exactly one open iteration.
- `createProject` and `ensureFirstIteration` are the only ways to obtain iteration 1.
- A requirement, test case, file, structure, or list node has exactly one `CONTAINS`. Children of a stack are reached through `HAS_CHILD`.
- A token identifies one node. Nodes of the same item share a stem. The suffix `@` plus the sequence is present on a node that was copied into that iteration.
- Each node has at most one `SUPERSEDES` predecessor and at most one successor.
- `openNextIteration` is the only operation that closes an iteration, and it does not rewrite an edge that already points at a node it leaves behind.
- A reader never sees a half iteration. The previous iteration stays open until the next one holds every item in the input and each requirement a carried test case covers.
- A test case is linked to a requirement the same iteration contains.
- A test execution stays on the test case `id` it was created against and is not copied. `IS_TEST_CASE_EXECUTION_FOR_TEST_CASE` and `IS_TEST_CASE_FOR_TEST_CASE_EXECUTION` stay on that test case.
- A test run stays on the `id` it was created against and is not copied.
- `IS_LIST_FOR_TEST_RUN` and `IS_TEST_RUN_FOR_LIST` are not carried. The list and the test run stay in the closed iteration, and both relations stay between them.

### What the new version holds

| On the new version, in the open iteration | On the item that stays, in the closed iteration |
|-------------------------------------------|--------------------------------------------------|
| A new `id` | The same `id` |
| The stem, `@`, and the sequence of the open iteration | The token it already had |
| `SUPERSEDES` to the node it was copied from | The `SUPERSEDES` it already had |
| Type, name, and `meta`, copied by value | Name and `meta` left as they were |
| For a file, a reference to the same stored bytes | That same reference, kept |
| For a structure or list, a copy of each child | The children, and their links, left as they were |
| `CONTAINS` from the new iteration | `CONTAINS` from the closed iteration, already there |

An item that is not in the input keeps its node and its edges. A requirement covered by a carried test case is carried with that test case.

### File bytes

Carrying a file forward does not copy its bytes. The closed iteration keeps the file node. The open iteration gets a new file node, and both nodes point at the same stored bytes. Opening the next iteration therefore still shows the file as it was.

`updateFile` in the open iteration stores a new set of bytes and points only the new file node at them. The file node in the closed iteration keeps pointing at the previous bytes.

```mermaid
flowchart TB
  subgraph replaced["When the open file is replaced"]
    Closed2["Closed file"] --> Previous["Previous bytes"]
    Open2["Open file"] --> Fresh["New bytes"]
  end
  subgraph opened["When the iteration opens"]
    Closed1["Closed file"] --> Bytes["Same stored bytes"]
    Open1["Open file"] --> Bytes
  end
```

The bytes themselves must be stored so that a later upload cannot overwrite them in place. If both nodes held one shared location, such as one SharePoint URL that the next upload replaces, the closed iteration would show the new file too. How the SharePoint document follows this rule is in [SharePoint](#sharepoint).

### Structures and lists

A carried structure keeps its root, children, and `HAS_LINK`s in the closed iteration. The open iteration gets a new root and a new child for each child: new `id`, the stem with `@` and the sequence of the open iteration, same `child` path, name and `meta` copied. That includes `meta.completeness`. The checklist names children by token. The copied checklist names the new child tokens. The checklist that stayed names the children that stayed. Both trees match their own checklist.

A `HAS_LINK` on a new structure child points at the new target when that target was carried. When the target was left behind, the new child has no link and the working slot is empty. The frozen child still links the item that stayed.

```mermaid
flowchart LR
  subgraph dossier1["Iteration 1, closed"]
    D1["STR2025-028-001"]
    P1[Plans]
    H1[Photos]
    F1["FIL2025-028-001"]
    F2["FIL2025-028-002"]
    D1 -->|HAS_CHILD| P1
    D1 -->|HAS_CHILD| H1
    P1 -->|HAS_LINK| F1
    H1 -->|HAS_LINK| F2
  end
  subgraph dossier2["Iteration 2, open"]
    D2["STR2025-028-001@2"]
    P2[Plans]
    H2["Photos, empty slot"]
    F3["FIL2025-028-001@2"]
    D2 -->|HAS_CHILD| P2
    D2 -->|HAS_CHILD| H2
    P2 -->|HAS_LINK| F3
  end
  D2 -->|SUPERSEDES| D1
```

A carried list copies its root and its entries the same way: new `id`, the stem with `@` and the sequence, same `child` path, name and `meta` copied. A `HAS_LINK` on a new entry points at the new target when that target was carried. When the target was left behind, that entry is absent from the new list. The frozen entry stays. A list a test run or a report reaches is not copied, so its links stay on the test case `id` in the closed iteration.


```mermaid
flowchart LR
  subgraph list1["Iteration 1, closed"]
    L1["LST2025-028-001"]
    R1["REQ2025-028-001"]
    R2["REQ2025-028-002"]
    L1 -->|HAS_LINK| R1
    L1 -->|HAS_LINK| R2
  end
  subgraph list2["Iteration 2, open"]
    L2["LST2025-028-001@2"]
    R3["REQ2025-028-001@2"]
    L2 -->|HAS_LINK| R3
  end
  L2 -->|SUPERSEDES| L1
```

### Relations

`openNextIteration` copies the relations named in this section. The frozen node keeps every edge that already points at it. Any other relation is carried only when both ends are carried: the new relation is between the new nodes, and the frozen relation stays. When only one end is carried, that node is copied and the relation is not. The frozen relation stays on the node that was left behind.

#### Containment

| Relation | Ends | When the item is carried |
|----------|------|--------------------------|
| `CONTAINS` | The iteration, to the requirement, test case, file, structure, or list | The new node is contained by the new iteration. The frozen node stays contained by the closed iteration. |
| `SUPERSEDES` | The new node, to the node it was copied from | Written on the new node. The frozen node keeps the `SUPERSEDES` it already had. |
| `HAS_REQUIREMENT`, `HAS_TEST_CASE`, `HAS_FILE`, `HAS_STRUCTURE`, `HAS_LIST` | The project, to that node | Added from the project to the new node. The frozen node keeps its link, so the project reaches every version. The current dossier is `workingSet`. |
| `HAS_CHILD` | A structure to each `structure_child`, or a list to each `list_child` | The children are copied with the stack. Each new child has `HAS_CHILD` from the new root. The frozen root keeps its children. A stack that is not carried has no new children. |

#### `HAS_LINK`

`HAS_LINK` runs from a `structure_child` or a `list_child` to its target. The child is copied only when its structure or list is carried. The target may be a requirement, a test case or a file.

| | Both ends carried | Only the structure or list | Only the target |
|--|-------------------|----------------------------|-----------------|
| Structure | The new child links the new target. The slot stays. | The new child has no `HAS_LINK`. The slot is empty. The frozen child still links the target. | The frozen `HAS_LINK` stays. The new target does not receive it and is not linked to a corresponding structure in the new iteration. |
| List | The new entry links the new target. | The entry is absent from the new list. The frozen entry stays. | The frozen `HAS_LINK` stays. The new target does not receive it and is not linked to a corresponding list in the new iteration. |

A target that is not a requirement, a test case or a file is never carried, so a carried stack follows the column “Only the structure or list”.

#### Named relations

| Relation | End carried | Behaviour |
|----------|-------------|-----------|
| `IS_FILE_FOR_PROJECT` | The file | The new file has `IS_FILE_FOR_PROJECT` to the same project. The frozen file keeps it. |
| `IS_LIST_FOR_PROJECT` | The list | The new list has `IS_LIST_FOR_PROJECT` to the same project. The frozen list keeps it. |
| `IS_OBJECT_FOR_REQUIREMENT` | The requirement | The same object has `IS_OBJECT_FOR_REQUIREMENT` to the new requirement. The frozen requirement keeps it. |
| `IS_PROJECT_FOR_LIST` | The list | The project has `IS_PROJECT_FOR_LIST` to the new list. The frozen list keeps it. |
| `IS_PROJECT_FOR_STRUCTURE` | The structure | The project has `IS_PROJECT_FOR_STRUCTURE` to the new structure. The frozen structure keeps it. |
| `IS_STRUCTURE_FOR_PROJECT` | The structure | The new structure has `IS_STRUCTURE_FOR_PROJECT` to the same project. The frozen structure keeps it. |
| `IS_REQUIREMENT_FOR_OBJECT` | The requirement | The new requirement has `IS_REQUIREMENT_FOR_OBJECT` to the same object. The frozen requirement keeps it. |
| `IS_REQUIREMENT_FOR_TEST_CASE` | Both the requirement and the test case | The new requirement has `IS_REQUIREMENT_FOR_TEST_CASE` to the new test case. The frozen relation stays. |
| `IS_REQUIREMENT_FOR_TEST_CASE` | Only the test case | Each requirement it covers is carried with the test case, so both ends are carried. The new relation is between the new nodes. The frozen relation stays. |
| `IS_TEST_CASE_FOR_REQUIREMENT` | Both the test case and the requirement | The new test case has `IS_TEST_CASE_FOR_REQUIREMENT` to the new requirement. The frozen relation stays. |
| `IS_TEST_CASE_FOR_REQUIREMENT` | Only the test case | Each requirement it covers is carried with the test case, so both ends are carried. The new relation is between the new nodes. The frozen relation stays. |
| `IS_TEST_CASE_FOR_REQUIREMENT` | Only the requirement | The new requirement has no `IS_TEST_CASE_FOR_REQUIREMENT` from that test case. The frozen relation stays. |
| `IS_REQUIREMENT_FOR_TEST_CASE` | Only the requirement | The new requirement has no `IS_REQUIREMENT_FOR_TEST_CASE` to that test case. The frozen relation stays. |
| `IS_TEST_CASE_EXECUTION_FOR_TEST_CASE` | The test case | The relation stays on the frozen test case. The new test case does not receive it. The execution is not copied. |
| `IS_TEST_CASE_FOR_TEST_CASE_EXECUTION` | The test case | The relation stays on the frozen test case. The new test case does not receive it. The execution is not copied. |
| `IS_TEST_CASE_FOR_TEST_SUITE` | The test case | The new test case has `IS_TEST_CASE_FOR_TEST_SUITE` to the same test suite. The frozen test case keeps it. |
| `IS_TEST_SUITE_FOR_TEST_CASE` | The test case | The same test suite has `IS_TEST_SUITE_FOR_TEST_CASE` to the new test case. The frozen test case keeps it. |

A token returns one node. The nodes of one item share a stem. The node in the open iteration is the one `workingSet` returns for that stem. A past node is the one that iteration contains. `SUPERSEDES` orders them from the open node back to the node it was copied from.

A frozen item that was left behind can still be taken into a later open iteration, without reopening the closed one. That revival is `reviveItem`. The new node takes the stem and the suffix of the open iteration, and `SUPERSEDES` points at the frozen node. The frozen token stays.

## Migration

Existing projects have requirements, test cases, files, structures, and lists, and no iteration. `ensureFirstIteration` is a one-off, idempotent migration:

1. Skip a project that already has a `HAS_ITERATION`.
2. Create iteration 1, `open`, `sequence` 1, and `HAS_ITERATION` from the project.
3. For each existing requirement, test case, file, structure, and list of that project: add `CONTAINS` from iteration 1. The token stays the token the project already has. Children of a structure or list stay on it through `HAS_CHILD`.
4. Leave every token, every `IS_*` pair, every `HAS_LINK`, every test run, and every file blob as they are.

After the migration the project behaves as a project that was created with iteration 1 still open. The first freeze happens when someone opens iteration 2 and chooses what to take. Test executions already in the project stay on these nodes, which are still the working copies.

## SharePoint

Sync runs from VNV to SharePoint. The event bridge captures events from SharePoint. Those events are not processed further in VNV. A change that arrives from SharePoint is out of scope for iterations.

### As is

Creating a project creates one SharePoint site and stores its id and URL on the project. The address uses the project name. That step copies no library, no list, and no file.

**Create workspace** in provisioning is the sync. Editing an item, uploading a file, or a schedule does not start it. The sync addresses a site under `venvog` named with the project token, and writes:

- One subsite for each project group except `admin`.
- One document library for each file structure, on each of those subsites, named after the structure. The library is created when that name is missing. Each child of the structure is requested as a folder, by the child names joined in order. The answer is discarded. A missing folder stops that library's walk. No file is placed in those folders.
- One SharePoint list for each default list. A default list is the built-in list of one node type, such as Requirements, Files, or TestCases. Each node of that type becomes a row, matched by the node `id`. A missing row is created. An existing row is overwritten with the current fields. The SharePoint row id is stored on the node.
- Each stored file, into the site library `Documents` under its storage key, when that path is absent.

A list is copied only when `meta.default` is set. A list someone created, and a list a test run or a report reaches, stays out of the sync.

A later **Create workspace** adds and overwrites. It removes nothing.

- A node that is not yet a row is created. A node that is already a row is overwritten. A node deleted in VNV leaves its row on the site.
- A storage key that is not yet under `Documents` is uploaded. A key that is already there is left as it is, including when the bytes in VNV have changed. A key removed from storage leaves its document on the site.
- A new file structure gets a library. A new group gets a subsite. A structure or a group that left VNV leaves its library or subsite in place. A new structure child gets no folder.

### To be

The same sync writes the open iteration onto the one project site. `createProject` still creates that site and copies nothing else. **Create workspace**, and the sync `openNextIteration` runs, both read the open iteration. `updateFile` on the open file replaces that file's document.

A sync adds what the open iteration contains and removes what it does not. A carried node keeps one place on the site, and that place shows the open node: the new `id`, and the token that is the stem, `@`, and the sequence. The closed node stays in VNV. It is not a second row, library, or document. One token stays one node.

The group subsites stay. A SharePoint event still does not start the sync, and it is still not applied in VNV.

### What the site shows

| What | Case | Behaviour |
|------|------|-----------|
| A node of a default list | Carried | The row of that stem is overwritten with the open node, including the new `id` and the suffixed token. |
| A node of a default list | Not carried | The row leaves the site. The closed iteration keeps the node. |
| A node of a default list | Created in the open iteration | The next sync adds its row. |
| A list | Carried | The SharePoint list of that stem stays. Its rows are the nodes the open iteration contains. |
| A list | Not carried | The SharePoint list leaves the site. The frozen list keeps its entries. |
| A list | A test run or a report reaches it | The list is not copied. Its links stay on the test case `id` in the closed iteration. |
| A file structure | Carried | The document library stays on each group subsite. Its folders are the children of the open structure. |
| A file structure | Not carried | The library leaves those subsites. |
| A file | Carried | `Documents` keeps one document for that stem and shows the open file's bytes. |
| A file | `updateFile` on the open file | That document is replaced. The closed file keeps the previous bytes, as in [File bytes](#file-bytes). |
| A file | Not carried | The document leaves `Documents`. |
| A file linked from another project | The link stays on the closed file | The sync does not upload that file for the open iteration. The other project still opens that closed file. |

An existing project keeps its site. Its current items are iteration 1, and the first sync is that iteration.

## Import and export

Excel, the JSON dataset, and the ZIP are one package. The workbook holds the items, the relations, the structures, the lists, and the checklist. The ZIP adds the file bytes.

### As is

Export writes the loaded project.

- Every node and every relation is included.
- A structure or a list with `meta.default` is one the project creates: the Dossier, and a default list such as Requirements, Files, or TestCases. It is not a row on `#Itm#Structures` or `#Itm#Lists`. A structure or a list someone created manually is a row on those sheets.
- The items a default list holds are still exported. A requirement is a row on `#Itm#Requirements`. A file is a row on `#Itm#Files`.
- The children are a separate sheet. The Dossier is missing from `#Itm#Structures`, and its child rows are written on `#Str#Dossier` when it has any. A default list does the same: Requirements has no row on `#Itm#Lists`, and its entries are written on `#Lst#Requirements` when it has any.
- The ZIP places a file on the dossier path of each file structure that links it. A file with no such link goes under `Files/`. The match is the path and the file name. The bytes are the stored bytes.

Import builds a new project from that package. It does not write into an existing project.

- A token that fails `Token.isValid` is replaced by `createAvailableToken`. Relations, children, and checklist entries follow that replacement.
- A structure that already exists under the same name is reused. A new project already has the default Dossier under that name.

### TO BE

#### Export of an iteration

Two approached are possible:

- The export names one iteration. With no name, it exports all the nodes of the open iteration. 
- All the nodes, including the nodes iteration, previous version, ... are exported. 

#### Import a few iterations later

In the case the export only contains nodes of an iteration (cfr first approach documentend in Export of an iteration), two approaches are possible:
  - The import matches on the stem of the token and thus ignores the iteration it is in. This means the import can override nodes in the new iteration, potentially with old data if the imported nodes have not changed.
  - The import matches on the full token and refuses updates that are in a closed state.

Take `REQ2025-028-001@2` from iteration 2, and import it while iteration 5 is open and contains `REQ2025-028-001@5`.

| | Match the stem | Match the complete token |
|--|----------------|--------------------------|
| What the row names | The stem. `@2` and `@5` are one item. | The full token. `@2` is that one node. |
| Iteration 5 already has this item | Update `REQ2025-028-001@5`. It keeps its `id` and its token. `REQ2025-028-001@2` stays as it was. | Refuse the row. Both nodes stay as they were. |
| The token is already the open node | Update that node. The `id` and the token stay. | Update that node. The `id` and the token stay. |
| The token names a closed node, and the open iteration has no later node | Follows [US-IT14](#us-it14): The node is added to the iteration and updated with the imported data. The frozen node stays unchanged. | Refuse the row. The frozen node stays. [US-IT14](#us-it14) is started on its own when someone takes that item forward. |

In the case all the nodes, including nodes iteration, previous version of nodes, (cfr second approach documentend in Export of an iteration), two different approaches are possible:

  - The import is treated as an overwrite of the complete version, including iterations. This means one could for example also create new iterations in the import, overwrite closed nodes from previous iterations, ... .
  - The import only updates according to the invariants described in this document, thus not overwriting closed nodes. it is however still possible to overwrite nodes in the open iteration, create new iterations, ... .

### Recommended approach

- The export is an export of a particular iteration. On import, the invariants described in this document are applied. The matching of tokens is on the complete token, not just on the stem.
  -> Chosen approach. However make a difference between backup and restore and import export.
- If necessary, it could be possible to export a complete project, including all it's iterations. On import, the invariants described in this document are applied. The matching of tokens is on the complete token, not just the stem.
- Hybride: Nodes from an old iteration may overwrite the nodes from the open iteration, as long as the node did not change since the export.

## User stories

### US-IT01 – A new project starts in iteration 1 {#us-it01}

**Issue:** [#113](https://github.com/infrasoftbe/vnv-platform/issues/113)

**As a** system engineer  
**I want** a new project to open already in iteration 1  
**so that** every requirement, test case, file, structure, and list I add belongs to an iteration from the start.

**Domain:** `createProject`, `createRequirement`, `createTestCase`, `createFile`, `createStructure`, `createList`

**Acceptance criteria**

- Creating a project creates iteration 1, sequence 1, open.
- The new project asks for no selection.
- A requirement, test case, file, structure, or list added in that project is contained by iteration 1, with the token assigned by the create operation for that type.
- `createTestCase` links the new test case to a requirement in that same iteration.
- `createFile` stores the blob. Placing it in a dossier slot links a `structure_child` of a structure in that same iteration.
- The project has no other iteration.

---

### US-IT02 – An edit inside the iteration is an update {#us-it02}

**Issue:** [#116](https://github.com/infrasoftbe/vnv-platform/issues/116)

**As a** system engineer  
**I want** a change to a requirement, test case, file, structure, or list to overwrite that item  
**so that** a correction during the round stays on the same item.

**Domain:** `updateRequirement`, `updateTestCase`, `updateFile`, `updateStructure`, `updateList`

**Mockup:** [The open iteration](../../../static/mockups/iterations/editor-iteration.png)

**Acceptance criteria**

- `updateRequirement` and `updateTestCase` keep the `id` and the token and replace `meta`.
- `updateFile` keeps the `id` and the token, stores a new blob, and points that file at the new digest.
- `updateStructure` keeps the structure `id` and token. Adding, renaming, moving, removing, or relinking a child, or replacing the structure's name or `meta`, changes that structure in place.
- `updateList` keeps the list `id` and token and replaces its name, `meta`, or entries in place.
- The iteration still contains that same node.
- Each of these operations is refused on a node whose iteration is closed.

---

### US-IT03 – Choose what the next iteration takes {#us-it03}

**Issue:** [#119](https://github.com/infrasoftbe/vnv-platform/issues/119)

**As a** system engineer  
**I want** to choose which requirements, test cases, files, structures, and lists go into the next iteration  
**so that** the next round continues from the items that still matter.

**Domain:** `addToNextIteration`, `openNextIteration`

**Mockup:** [Add to next iteration](../../../static/mockups/iterations/editor-iteration.png) · [Review what is carried forward](../../../static/mockups/iterations/carry-forward.png)

**Acceptance criteria**

- On the open iteration, including iteration 1, the editor search and selection lists offer Add to next iteration on the current selection.
- Add to next iteration adds those nodes to the input of the next iteration. A test case also adds each requirement it covers. That requirement stays in the input while the test case is in it.
- A list that a test run or a report reaches is refused.
- A node outside the open iteration cannot be added.
- Opening the next iteration shows that input. One tab per item type. Each tab is a paged list of the items that will be carried.
- A row in that list can be removed from the input. A requirement a test case in the input covers stays while that test case is in the input.
- When a structure or list in the input links an item that is not in the input, the review says that this link will be absent on the working items. The tokens of the items in the input stay.
- Confirming applies the input. This is one transaction, or an eventually consistent completion of that same whole. The previous iteration is closed and the new one is open together. A reader never sees a half iteration.
- Confirming with an empty input opens the next iteration with no carried items.

---

### US-IT04 – Taken items freeze, and later work is a new version {#us-it04}

**Issue:** [#122](https://github.com/infrasoftbe/vnv-platform/issues/122)

**As a** system engineer  
**I want** the items I took over to keep the state they had, and later changes to become a new version  
**so that** the closed iteration remains the record of that round.

**Domain:** `openNextIteration`, `updateRequirement`, `updateTestCase`, `updateFile`, `updateStructure`, `updateList`

**Mockup:** [The closed iteration and the open iteration](../../../static/mockups/iterations/editor-iteration.png)

**Acceptance criteria**

- After the next iteration opens, the closed iteration still holds the same `id`, the same token, and the same content. The edges that pointed at that `id` still point at it.
- The working item is a new `id`, contained by the new iteration, with `SUPERSEDES` to the closed node. Its token is the stem, `@`, and the sequence of the new iteration. The content is the copied content until an update.
- An update in the new iteration changes the new node and keeps its token. The node in the closed iteration keeps its content.
- An item that was not in the input keeps its token in the closed iteration only, has no new version, and refuses its update operation. A requirement covered by a carried test case is carried with that test case.
- A test execution that assessed a taken test case still points at the original `id`. Shown to the user, the execution names the stem and the frozen token. The run itself stays on the closed iteration.
- The requirement link, the file bytes, the structure, and the list are carried in that same `openNextIteration`, as in [US-IT05](#us-it05)–[US-IT08](#us-it08).
- A relation in [Named relations](#named-relations) is copied as that table says.
- Any other relation is copied only when both ends are carried. When only one end is carried, the new node is copied without that relation. The frozen relation stays.

---

### US-IT05 – A carried test case brings its requirement {#us-it05}

**Issue:** [#125](https://github.com/infrasoftbe/vnv-platform/issues/125)

**As a** system engineer  
**I want** a test case I took over to bring the requirement it covers  
**so that** the next round still shows what that test case verifies, and the closed round still shows the link it had.

**Domain:** `openNextIteration`

**Mockup:** [A test case keeps its requirement in the set](../../../static/mockups/iterations/carry-forward.png)

**Acceptance criteria**

- This copy runs inside the same `openNextIteration` as [US-IT04](#us-it04). The iteration opens when every selected item has been copied.
- Carrying a test case carries each requirement it covers, even when that requirement was not added.
- The new test case links the new requirement. Each new token is the stem of the copied node, `@`, and the sequence of the open iteration.
- The closed iteration still shows the original link, on the original nodes.
- A requirement that no carried test case covers stays in the closed iteration when it was not added.

---

### US-IT06 – A carried file keeps the same bytes {#us-it06}

**Issue:** [#128](https://github.com/infrasoftbe/vnv-platform/issues/128)

**As a** system engineer  
**I want** a file I took over to keep the bytes it had, until I replace them in the new iteration  
**so that** the closed iteration still shows that file as it was.

**Domain:** `openNextIteration`, `updateFile`

**Acceptance criteria**

- This copy runs inside the same `openNextIteration` as [US-IT04](#us-it04). The iteration opens when every selected item has been copied.
- Carrying a file forward does not copy its bytes. The closed file and the new file point at the same stored bytes.
- `updateFile` in the open iteration stores a new set of bytes and points only the new file at them. The frozen file keeps its digest.
- The bytes are stored so that a later upload cannot overwrite them in place.

---

### US-IT07 – A carried structure keeps its child nodes {#us-it07}

**Issue:** [#130](https://github.com/infrasoftbe/vnv-platform/issues/130)

**As a** system engineer  
**I want** a structure I took over to keep its child nodes, and the working structure to link the requirement, test case, or file I took with it  
**so that** the closed iteration still shows the dossier of that round.

**Domain:** `openNextIteration`

**Mockup:** [A structure warns when a linked file stays behind](../../../static/mockups/iterations/carry-forward.png)

**Acceptance criteria**

- This copy runs inside the same `openNextIteration` as [US-IT04](#us-it04). The iteration opens when every selected item has been copied.
- A carried structure stays in the closed iteration with its slots unchanged.
- The open iteration has a new structure, same child paths. Its token is the stem, `@`, and the sequence of the open iteration. Each child is a new `id`. Its token is that child’s token with the same suffix. Name and `meta` are copied, including `meta.completeness`. The copied checklist names the new child tokens.
- A child whose target is a requirement, a test case, or a file links the new target when that target was carried.
- When that target was left behind, the new child has no `HAS_LINK` and the slot is empty. The child that stayed still links the target.
- A target that is not a requirement, a test case, or a file is not carried. The new child has no `HAS_LINK`. The child that stayed still links that target.
- When the structure is not carried and the target is, the frozen `HAS_LINK` stays. The new target does not receive it.

---

### US-IT08 – A carried list keeps its entries {#us-it08}

**Issue:** [#133](https://github.com/infrasoftbe/vnv-platform/issues/133)

**As a** system engineer  
**I want** a list I took over to keep its entries, and the working list to hold the entries whose targets I took with it  
**so that** the closed iteration still shows the list of that round.

**Domain:** `openNextIteration`

**Mockup:** [A list warns when an entry stays behind](../../../static/mockups/iterations/carry-forward.png) · [The run sheet stays off the list](../../../static/mockups/iterations/editor-iteration.png)

**Acceptance criteria**

- This copy runs inside the same `openNextIteration` as [US-IT04](#us-it04). The iteration opens when every selected item has been copied.
- A carried list stays in the closed iteration with its entries unchanged.
- The open iteration has a new list. Its token is the stem, `@`, and the sequence of the open iteration. Each entry is a new `id`. Its token is that entry’s token with the same suffix.
- An entry whose target was carried links the new target.
- An entry whose target was left behind is absent from the new list and still present on the list that stayed.
- When the list is not carried and the target is, the frozen `HAS_LINK` stays. The new target does not receive it.
- A list a test run or a report reaches is not copied. Its links stay on the test case `id` in the closed iteration.

---

### US-IT09 – Open a closed iteration {#us-it09}

**Issue:** [#136](https://github.com/infrasoftbe/vnv-platform/issues/136)

**As a** programme manager  
**I want** to open a closed iteration and see its requirements, test cases, files, structures, and lists as they were frozen  
**so that** I can show what that round contained.

**Domain:** `iterationContents`

**Mockup:** [Select an iteration](../../../static/mockups/iterations/editor-iteration.png)

**Acceptance criteria**

- Choosing a closed iteration lists the requirements, test cases, files, structures, and lists that iteration contains, under the tokens of the nodes that stayed there. A carried item shows the same stem as its working node.
- Their content is the content of the nodes that stayed in that iteration.
- A structure or list is shown with the children and `HAS_LINK`s that stayed on it.
- The closed iteration offers no save and no replace.
- The open iteration stays the working set when this view is left.

---

### US-IT10 – Existing projects receive iteration 1 {#us-it10}

**Issue:** [#139](https://github.com/infrasoftbe/vnv-platform/issues/139)

**As an** administrator  
**I want** every existing project to receive an open first iteration that contains its current requirements, test cases, files, structures, and lists  
**so that** those projects follow the same rules without rewriting their items.

**Domain:** `ensureFirstIteration`

**Acceptance criteria**

- A project with no iteration receives iteration 1, sequence 1, open.
- Each existing requirement, test case, file, structure, and list keeps its token and is contained by that iteration. Children stay on their structure or list.
- Tokens, `IS_*` pairs, `HAS_LINK`s, `HAS_CHILD` links, test runs, executions, and file blobs stay as they are.
- Running the migration again changes nothing.
- A project created after this change already has iteration 1 and is skipped.

---

### US-IT11 – SharePoint follows the open iteration {#us-it11}

**Issue:** [#141](https://github.com/infrasoftbe/vnv-platform/issues/141)

**As a** system engineer  
**I want** the project SharePoint site to show the open iteration  
**so that** the portal and the working set name the same items.

**Domain:** `openNextIteration`, **Create workspace**

**Acceptance criteria**

- The project keeps its one SharePoint site. Opening the next iteration keeps that site and shows the new iteration.
- **Create workspace** writes the open iteration onto that site.
- A requirement, test case, file, structure, or list created in the open iteration is added on the next sync.
- A carried node has a new token: the stem, `@`, and the sequence of the open iteration. The site points at that node. The closed node keeps its token. The closed node is not a second row, library, or document.
- An item that was not carried leaves the site. The closed iteration still has that item.
- The result list of a test run or a report is not taken forward. It keeps pointing at the test case of the closed iteration.
- The document libraries and folders come from the file structures in the open iteration.
- A file linked from another project keeps that link on the closed file. The other project still opens that closed file.

---

### US-IT12 – A change from SharePoint is out of scope {#us-it12}

**Issue:** [#143](https://github.com/infrasoftbe/vnv-platform/issues/143)

**As a** system engineer  
**I want** iterations to leave a change that arrives from SharePoint unprocessed  
**so that** this work follows the sync that exists today, from VNV to SharePoint.

**Acceptance criteria**

- The event bridge captures events from SharePoint. Those events are not processed further in VNV.
- Iterations do not apply a SharePoint change to an open item or to a closed item.

---

### US-IT13 – Replacing a file updates the SharePoint document {#us-it13}

**Issue:** [#145](https://github.com/infrasoftbe/vnv-platform/issues/145)

**As a** system engineer  
**I want** a file I replace in the open iteration to update the SharePoint document, while the closed iteration keeps the previous file  
**so that** the portal shows the working file and the closed round still shows the file that was reviewed.

**Domain:** `updateFile`, `openNextIteration`

**Acceptance criteria**

- The bytes follow [US-IT06](#us-it06).
- The site keeps one document for that file stem, showing the open iteration’s file.
- Replacing the file in the open iteration updates that document.
- The closed iteration keeps the previous file.

---

### US-IT14 – A frozen item can be taken into the open iteration {#us-it14}

**As a** system engineer  
**I want** to take a requirement, test case, file, structure, or list that was left in a closed iteration into the open iteration  
**so that** a later round can pick up an item that was not carried at the time.

**Domain:** `reviveItem`. This is not `openNextIteration`.

**Acceptance criteria**

- The closed iteration stays closed.
- The new node takes the stem, `@`, and the sequence of the open iteration.
- `SUPERSEDES` points at the frozen node.
- The frozen token stays.
