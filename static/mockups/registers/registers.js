(function () {
  var COLORS = {
    log: "#2d82dd",
    actie: "#d97706",
    vorderstaat: "#0284c7",
    factuur: "#0f766e",
    vraag: "#7c3aed",
    beslissing: "#334155",
    risico: "#dc2626",
    afgehandeld: "#15803d",
    open: "#2563eb",
    dicht: "#64748b",
    "te laat": "#dc2626",
    opgemaakt: "#b45309",
    goedgekeurd: "#15803d",
    betaald: "#0f766e",
    definitief: "#334155",
    Gefaald: "#c9190b"
  };

  var screens = [
    { id: "project", href: "project.html", label: "Registers" },
    { id: "execution", href: "execution.html", label: "Failed execution" },
    { id: "question", href: "question.html", label: "Question" },
    { id: "invoice", href: "invoice.html", label: "Invoice" }
  ];

  var blurbs = {
    project: "View opens the register detail. A question offers a decision and an action. The Register menu still creates a register on the project.",
    execution: "registerCreations on the failed execution returns a question, an action, a risk, and a log.",
    question: "The question detail offers the registers a question allows: a decision and an action.",
    invoice: "A decision on an invoice records what was decided and closes the invoice to goedgekeurd.",
    "chain-execution": "The execution lists the question and the decision. The question shows only the execution token as a link.",
    "chain-testcase": "The test case lists the question and the decision. The question shows only the test case token as a link.",
    "chain-requirement": "The requirement lists the question and the decision. The question shows only the requirement token as a link.",
    "chain-file": "The file lists the question and the decision. The question shows only the file token as a link."
  };

  function pill(text, key) {
    var color = COLORS[key] || COLORS[text] || "#94a3b8";
    return '<span class="pill" style="background:' + color + '">' + text + "</span>";
  }

  var chainNav = [
    { id: "chain-execution", href: "chain-execution.html", label: "Execution" },
    { id: "chain-testcase", href: "chain-testcase.html", label: "Test case" },
    { id: "chain-requirement", href: "chain-requirement.html", label: "Requirement" },
    { id: "chain-file", href: "chain-file.html", label: "File" }
  ];

  var chains = {
    "chain-execution": {
      tab: "Test Run",
      kind: "Test case execution",
      name: "Double valve on the supply line",
      token: "TCEX2025-028-021",
      question: "REG2025-028-007",
      decision: "REG2025-028-008",
      questionName: "Two single valves"
    },
    "chain-testcase": {
      tab: "Items",
      kind: "Test case",
      name: "Double valve on the supply line",
      token: "TCAS2025-028-014",
      question: "REG2025-028-017",
      decision: "REG2025-028-018",
      questionName: "Double valve required"
    },
    "chain-requirement": {
      tab: "Items",
      kind: "Requirement",
      name: "Supply line valve",
      token: "REQ2025-028-014",
      question: "REG2025-028-019",
      decision: "REG2025-028-020",
      questionName: "Valve on the supply line"
    },
    "chain-file": {
      tab: "Structure",
      kind: "File",
      name: "Supply line photo",
      token: "FIL2025-028-014",
      question: "REG2025-028-021",
      decision: "REG2025-028-022",
      questionName: "Photo of the supply line"
    }
  };

  function shell(screen, tab, nav) {
    var items = nav || screens;
    return (
      '<div class="storybar"><span class="kicker">Registers</span>' +
      items.map(function (item) {
        return '<a class="chip' + (item.id === screen ? " active" : "") + '" href="' + item.href + '">' + item.label + "</a>";
      }).join("") +
      '<span class="blurb">' + blurbs[screen] + "</span></div>" +
      '<div class="screen">' +
        '<header class="mast"><div class="brand">INFRASOFT STEPS</div><span>Editor · PR2025-028</span></header>' +
        '<div class="modhead"><div><div class="modname">Editor</div><div class="modproj">PR2025-028</div></div></div>' +
        '<div class="headerbar">' +
          '<div class="tabs">' +
          ["Structure", "List", "Items", "Linker", "Register", "Test Run"].map(function (name) {
            return '<button class="tab' + (name === tab ? " active" : "") + '" type="button">' + name + "</button>";
          }).join("") +
          "</div>" +
          '<button class="btn secondary" type="button">Full screen</button>' +
        "</div>" +
        '<div class="stage"><div class="stage-main" id="main"></div></div>' +
      "</div>"
    );
  }

  function hero(crumbs, metrics, actions) {
    return (
      '<section class="hero">' +
        '<div class="crumbs">' + crumbs + "</div>" +
        '<div class="metrics">' + metrics + "</div>" +
        '<div class="actions">' + actions + "</div>" +
      "</section>" +
      '<div id="banner"></div>'
    );
  }

  function metric(label, value) {
    return '<span class="metric"><i>' + label + "</i><b>" + value + "</b></span>";
  }

  var executionRef = {
    title: "Item",
    hint: "Read-only. The register is created for this item.",
    fields: [
      { label: "Token", value: "TCEX2025-028-021" },
      { label: "Type", value: "Test case execution" },
      { label: "Name", value: "Double valve on the supply line" },
      { label: "Status", value: "Gefaald" }
    ]
  };

  var projectRef = {
    title: "Project",
    hint: "Read-only. The register is created on this project.",
    fields: [{ label: "Token", value: "PR2025-028" }]
  };

  function followsRef(source) {
    return {
      title: "Follows",
      hint: "Read-only. The new register follows this register.",
      fields: [
        { label: "Token", value: source.token },
        { label: "Name", value: source.name },
        { label: "Category", value: source.category },
        { label: "Status", value: source.status }
      ]
    };
  }

  function createFormMarkup() {
    return '<div class="overlay" id="modal" hidden><div class="dialog"><div class="pfhead"><h3 id="create-title">New register</h3></div>' +
      '<div class="sheet split-form">' +
        '<section class="form-block">' +
          '<h4>Register</h4>' +
          '<p class="hint" id="create-lead"></p>' +
          '<div class="fixed"><span>Category</span><b id="create-category"></b><span>Status</span><b id="create-status"></b></div>' +
          '<label class="field">Assignee</label><input class="field" id="create-assignee" />' +
          '<label class="field">Name</label><input class="field" id="create-name" />' +
          '<label class="field">Description</label><textarea id="create-description"></textarea>' +
        "</section>" +
        '<aside class="form-block ref" id="create-reference"></aside>' +
      "</div>" +
      '<div class="foot"><button class="btn secondary" type="button" id="cancel">Cancel</button>' +
        '<button class="btn primary" type="button" id="save">Save</button></div></div></div>';
  }

  function fillCreateForm(spec) {
    document.getElementById("create-title").textContent = "New " + spec.category;
    document.getElementById("create-lead").textContent = "These fields belong to the register. The " + spec.category + " is " + spec.status + ".";
    document.getElementById("create-category").textContent = spec.category;
    document.getElementById("create-status").textContent = spec.status;
    document.getElementById("create-assignee").value = spec.assignee || "Client";
    document.getElementById("create-name").value = spec.name || "";
    document.getElementById("create-description").value = spec.description || "";
    document.getElementById("create-reference").innerHTML =
      "<h4>" + spec.reference.title + "</h4><p class=\"hint\">" + spec.reference.hint + "</p>" +
      spec.reference.fields.map(function (field) {
        var control = field.multiline
          ? '<textarea readonly>' + field.value + "</textarea>"
          : '<input class="field" readonly value="' + field.value + '" />';
        return '<label class="field">' + field.label + "</label>" + control;
      }).join("");
    document.getElementById("modal").hidden = false;
    document.getElementById("cancel").onclick = function () {
      document.getElementById("modal").hidden = true;
    };
    document.getElementById("save").onclick = function () {
      document.getElementById("modal").hidden = true;
      if (spec.onSave) spec.onSave();
    };
  }

  function render(options) {
    var root = document.getElementById("app");
    var chain = chains[options.screen];
    var formBlurbs = {
      vraag: "The form creates the question. The item it is created for is a read-only reference: token, type, name, description, and status.",
      actie: "The form creates the action. The item it is created for is a read-only reference: token, type, name, and status.",
      risico: "The form creates the risk. The item it is created for is a read-only reference: token, type, name, and status.",
      log: "The form creates the log. The item it is created for is a read-only reference: token, type, name, and status.",
      beslissing: "The form creates the decision. The question it follows is a read-only reference: token, name, category, and status.",
      factuur: "The form creates the invoice. The project it is created on is a read-only reference: its token.",
      vorderstaat: "The form creates the progress statement. The project it is created on is a read-only reference: its token."
    };
    var chip = { vraag: "execution", actie: "execution", risico: "execution", log: "execution", factuur: "project", vorderstaat: "project", beslissing: "question" }[options.screen] || options.screen;
    if (formBlurbs[options.screen]) blurbs[chip] = formBlurbs[options.screen];
    var itemForm = { vraag: "Vraag", actie: "Actie", risico: "Risico", log: "Log" }[options.screen];
    var projectForm = { factuur: "Factuur", vorderstaat: "Vorderstaat" }[options.screen];
    root.innerHTML = shell(
      chip,
      chain ? chain.tab : options.screen === "execution" || itemForm ? "Test Run" : "Register",
      chain ? chainNav : null
    );
    if (options.screen === "project" || projectForm) paintProject(projectForm || null);
    if (options.screen === "execution" || itemForm) paintExecution(itemForm || null);
    if (options.screen === "question" || options.screen === "beslissing") paintQuestion(options.screen === "beslissing" ? "Beslissing" : null);
    if (options.screen === "invoice") paintInvoice();
    if (chain) paintChain(chain);
  }

  function paintChain(chain) {
    document.getElementById("main").innerHTML =
      hero(
        '<span class="dim">' + chain.kind + '</span><span class="sep">/</span><span>' + chain.name + "</span>",
        metric("Registers", "2"),
        ""
      ) +
      '<div class="workspace split"><div class="col"><table><thead><tr><th>name</th><th>category</th><th>status</th><th>token</th></tr></thead><tbody>' +
        '<tr class="selected"><td>' + chain.questionName + "</td><td>" + pill("vraag", "vraag") + "</td><td>" + pill("dicht", "dicht") +
        '</td><td class="token">' + chain.question + "</td></tr>" +
        "<tr><td>Accepted</td><td>" + pill("beslissing", "beslissing") + "</td><td>" + pill("definitief", "definitief") +
        '</td><td class="token">' + chain.decision + "</td></tr></tbody></table></div>" +
        '<aside class="drawer"><div class="pfhead"><h2>' + chain.questionName + '</h2></div><div class="pfbody">' +
          '<dl class="fields"><dt>Category</dt><dd>' + pill("vraag", "vraag") + "</dd>" +
            "<dt>Status</dt><dd>" + pill("dicht", "dicht") + "</dd>" +
            '<dt>For</dt><dd><a class="token" href="#item">' + chain.token + "</a></dd>" +
            "<dt>Followed by</dt><dd class=\"token\">" + chain.decision + "</dd></dl>" +
          "<div class=\"chain\"><p>For the item. Follows no register.</p></div>" +
        "</div></aside></div>";
  }

  function paintProject(openKind) {
    var open = null;
    var pending = openKind;
    var registers = [
      { date: "27/11/2026", author: "Verifier", assignee: "Client", name: "Two single valves", description: "Two single valves were installed where the test requires a double valve.", category: "vraag", status: "open", token: "REG2025-028-007" },
      { date: "27/11/2026", author: "Client", assignee: "Client", name: "Invoice 2025-014", description: "Progress invoice for the supply line.", category: "factuur", status: "opgemaakt", token: "REG2025-028-011" }
    ];

    function followButtons(register) {
      if (register.category === "vraag") {
        return '<button class="btn primary" type="button" data-follow="Beslissing">Beslissing</button>' +
          '<button class="btn secondary" type="button" data-follow="Actie">Actie</button>';
      }
      if (register.category === "factuur" && register.status === "opgemaakt") {
        return '<button class="btn primary" type="button" data-follow="Beslissing">Beslissing</button>';
      }
      return '<span class="none">No creation.</span>';
    }

    function draw() {
      var selected = null;
      registers.forEach(function (register) {
        if (register.token === open) selected = register;
      });
      var body = registers.map(function (register) {
        return "<tr" + (register.token === open ? ' class="selected"' : "") + "><td>" + register.date + "</td><td>" + register.author +
          "</td><td>" + register.assignee + "</td><td>" + register.name + "</td><td>" + register.description + "</td><td>" +
          pill(register.category, register.category) + "</td><td>" + pill(register.status, register.status) +
          '</td><td class="token">' + register.token + '</td><td><button class="btn secondary tiny" type="button" data-view="' +
          register.token + '">View</button></td></tr>';
      }).join("");
      var drawer = "";
      if (selected) {
        drawer =
          '<aside class="drawer"><div class="pfhead"><h2>' + selected.name + "</h2></div><div class=\"pfbody\">" +
            '<div class="follow"><p>Follow</p><div class="actions">' + followButtons(selected) + "</div></div>" +
            '<dl class="fields"><dt>Category</dt><dd>' + pill(selected.category, selected.category) + "</dd>" +
              "<dt>Status</dt><dd>" + pill(selected.status, selected.status) + "</dd>" +
              "<dt>Description</dt><dd>" + selected.description + "</dd></dl>" +
            '<div id="form" hidden></div></div></aside>';
      }
      document.getElementById("main").innerHTML =
        hero(
          '<span class="dim">Type register</span><span class="sep">/</span><span>' + (selected ? selected.name : "No register selected") + "</span>",
          metric("Registers", String(registers.length)) + metric("Filters", "0"),
          '<div class="menu"><button class="btn primary" type="button" id="menu-btn">Register</button>' +
            '<div class="menu-panel" id="menu" hidden>' +
              ["Vraag", "Beslissing", "Actie", "Risico", "Log", "Factuur", "Vorderstaat"].map(function (label) {
                return '<button type="button" data-create="' + label + '">' + label + "</button>";
              }).join("") +
              "<hr />" +
              '<button type="button" disabled>Edit selected register</button>' +
              '<button type="button" disabled>Delete selected register</button>' +
            "</div></div>" +
            '<button class="btn secondary" type="button">Refresh</button>'
        ) +
        '<div class="workspace' + (selected ? " split" : "") + '"><div class="col"><table id="grid"><thead><tr>' +
          "<th>create_dt</th><th>author</th><th>assignee</th><th>name</th><th>description</th><th>category</th><th>status</th><th>token</th><th></th>" +
          "</tr></thead><tbody>" + body + "</tbody></table></div>" + drawer + "</div>" + createFormMarkup();

      function projectSpec(kind) {
        var creates = {
          Vraag: { category: "vraag", status: "open" },
          Beslissing: { category: "beslissing", status: "definitief" },
          Actie: { category: "actie", status: "open" },
          Risico: { category: "risico", status: "open" },
          Log: { category: "log", status: "afgehandeld" },
          Factuur: { category: "factuur", status: "opgemaakt", name: "Invoice 2025-014", description: "Progress invoice for the supply line.", token: "REG2025-028-011" },
          Vorderstaat: { category: "vorderstaat", status: "opgemaakt", token: "REG2025-028-035" }
        };
        var create = creates[kind];
        create.reference = projectRef;
        create.onSave = function () {
          document.getElementById("banner").innerHTML =
            '<div class="callout ok">' + (create.token ? create.token + " is a " + create.category + ", " + create.status + ". " : "") +
            "It is created on the project. It follows no register, and it writes no other status.</div>";
        };
        return create;
      }

      document.getElementById("menu-btn").onclick = function () {
        var panel = document.getElementById("menu");
        panel.hidden = !panel.hidden;
      };
      document.getElementById("menu").onclick = function (event) {
        var button = event.target.closest("[data-create]");
        if (!button) return;
        document.getElementById("menu").hidden = true;
        fillCreateForm(projectSpec(button.getAttribute("data-create")));
      };
      document.getElementById("grid").onclick = function (event) {
        var button = event.target.closest("[data-view]");
        if (!button) return;
        open = button.getAttribute("data-view");
        draw();
      };
      var follow = document.querySelector(".follow");
      if (follow) {
        follow.onclick = function (event) {
          var button = event.target.closest("[data-follow]");
          if (!button) return;
          var kind = button.getAttribute("data-follow");
          var followed = selected;
          fillCreateForm({
            category: kind === "Beslissing" ? "beslissing" : "actie",
            status: kind === "Beslissing" ? "definitief" : "open",
            description: "Recorded on " + followed.name + ".",
            reference: followsRef(followed),
            onSave: function () {
              document.getElementById("banner").innerHTML =
                '<div class="callout ok">' + kind + " follows " + followed.token + ". The description records what was decided or done.</div>";
            }
          });
        };
      }
      if (pending) {
        var kind = pending;
        pending = null;
        fillCreateForm(projectSpec(kind));
      }
    }

    draw();
  }

  function paintExecution(openKind) {
    var creates = {
      Vraag: { title: "Vraag", category: "vraag", token: "REG2025-028-007", status: "open", description: "Two single valves were installed where the test requires a double valve." },
      Actie: { title: "Actie", category: "actie", token: "REG2025-028-030", status: "open", description: "" },
      Risico: { title: "Risico", category: "risico", token: "REG2025-028-031", status: "open", description: "" },
      Log: { title: "Log", category: "log", token: "REG2025-028-033", status: "afgehandeld", description: "" }
    };
    document.getElementById("main").innerHTML =
      hero(
        '<span class="dim">Test case execution</span><span class="sep">/</span><span>Double valve on the supply line</span>',
        metric("Status", "Gefaald"),
        '<button class="btn primary" type="button" data-create="Vraag">Vraag</button>' +
          '<button class="btn secondary" type="button" data-create="Actie">Actie</button>' +
          '<button class="btn secondary" type="button" data-create="Risico">Risico</button>' +
          '<button class="btn secondary" type="button" data-create="Log">Log</button>'
      ) +
      '<div class="workspace"><div class="col"><table><thead><tr><th>name</th><th>token</th><th>test case</th><th>status</th></tr></thead><tbody>' +
        '<tr class="selected"><td>Double valve on the supply line</td><td class="token">TCEX2025-028-021</td><td class="token">TCAS2025-028-014</td><td>' +
        pill("Gefaald", "Gefaald") + "</td></tr></tbody></table></div></div>" + createFormMarkup();

    function openCreate(kind) {
      var create = creates[kind];
      var reference = executionRef;
      if (create.category === "vraag") {
        reference = {
          title: executionRef.title,
          hint: executionRef.hint,
          fields: [
            executionRef.fields[0],
            executionRef.fields[1],
            executionRef.fields[2],
            { label: "Description", value: "Two single valves were installed.", multiline: true },
            executionRef.fields[3]
          ]
        };
      }
      fillCreateForm({
        category: create.category,
        status: create.status,
        name: create.category === "vraag" ? "Two single valves" : "",
        description: create.description,
        reference: reference,
        onSave: function () {
          document.getElementById("banner").innerHTML =
            '<div class="callout ok">' + create.token + " is a " + create.category + ", " + create.status + ", for TCEX2025-028-021. The execution stays Gefaald.</div>";
        }
      });
    }

    document.querySelector(".actions").onclick = function (event) {
      var button = event.target.closest("[data-create]");
      if (!button) return;
      openCreate(button.getAttribute("data-create"));
    };
    if (openKind) openCreate(openKind);
  }

  function paintQuestion(openKind) {
    var state = { status: "open", decision: null, action: null, actionStatus: "open" };
    var pending = openKind;
    var questionRef = followsRef({ token: "REG2025-028-007", name: "Two single valves", category: "vraag", status: "open" });
    draw();

    function draw() {
      var follows = "";
      if (state.decision) {
        follows += "<p>Followed by <b class=\"token\">" + state.decision + "</b> · beslissing · " + pill("definitief", "definitief") + "</p>";
      }
      if (state.action) {
        follows += "<p>Followed by <b class=\"token\">" + state.action + "</b> · actie · " + pill(state.actionStatus, state.actionStatus) +
          ". The description records what was done.</p>";
      }
      var done = state.action && state.actionStatus === "open"
        ? '<button class="btn secondary" type="button" id="done">Mark action done</button>'
        : "";
      document.getElementById("main").innerHTML =
        hero(
          '<span class="dim">Type register</span><span class="sep">/</span><span>Two single valves</span>',
          metric("Registers", "2"),
          ""
        ) +
        '<div class="workspace split"><div class="col"><table><thead><tr><th>name</th><th>category</th><th>status</th><th>token</th></tr></thead><tbody>' +
          '<tr class="selected"><td>Two single valves</td><td>' + pill("vraag", "vraag") + "</td><td>" + pill(state.status, state.status) +
          '</td><td class="token">REG2025-028-007</td></tr></tbody></table></div>' +
          '<aside class="drawer"><div class="pfhead"><h2>Two single valves</h2></div><div class="pfbody">' +
            '<div class="follow"><p>Follow</p><div class="actions">' +
              '<button class="btn primary" type="button" id="decide">Beslissing</button>' +
              '<button class="btn secondary" type="button" id="act">Actie</button>' + done +
            "</div></div>" +
            '<dl class="fields"><dt>Category</dt><dd>' + pill("vraag", "vraag") + "</dd>" +
              "<dt>Status</dt><dd>" + pill(state.status, state.status) + "</dd>" +
              "<dt>For</dt><dd class=\"token\">TCEX2025-028-021 · Gefaald</dd>" +
              "<dt>Description</dt><dd>Two single valves were installed where the test requires a double valve.</dd></dl>" +
            '<div class="chain"><p>For the execution. Follows no register.</p>' + follows + "</div>" +
            "</div></aside></div>" + createFormMarkup();

      var decide = document.getElementById("decide");
      if (decide) {
        decide.onclick = function () {
          fillCreateForm({
            category: "beslissing",
            status: "definitief",
            name: "Accepted",
            description: "Two single valves are accepted in place of the double valve.",
            reference: questionRef,
            onSave: function () {
              state.status = "dicht";
              state.decision = "REG2025-028-008";
              draw();
              document.getElementById("banner").innerHTML =
                '<div class="callout ok">REG2025-028-008 records what was decided. The decision is closed, so the question closes with it. The execution stays Gefaald.</div>';
            }
          });
        };
      }
      var act = document.getElementById("act");
      if (act) {
        act.onclick = function () {
          fillCreateForm({
            category: "actie",
            status: "open",
            description: "Recorded what was done for the two single valves.",
            reference: questionRef,
            onSave: function () {
              state.action = "REG2025-028-009";
              state.actionStatus = "open";
              draw();
              document.getElementById("banner").innerHTML =
                '<div class="callout info">REG2025-028-009 records what was done. The action stays open, and the question stays open with it.</div>';
            }
          });
        };
      }
      var done = document.getElementById("done");
      if (done) {
        done.onclick = function () {
          state.actionStatus = "dicht";
          state.status = "dicht";
          draw();
          document.getElementById("banner").innerHTML =
            '<div class="callout ok">The action is closed. The question closes with it. The execution stays Gefaald.</div>';
        };
      }
      if (pending === "Beslissing" && decide) {
        pending = null;
        decide.onclick();
      }
    }
  }

  function paintInvoice() {
    var status = "opgemaakt";
    draw();

    function draw() {
      document.getElementById("main").innerHTML =
        hero(
          '<span class="dim">Type register</span><span class="sep">/</span><span>Invoice 2025-014</span>',
          metric("Registers", "2"),
          ""
        ) +
        '<div class="workspace split"><div class="col"><table><thead><tr><th>name</th><th>category</th><th>status</th><th>token</th></tr></thead><tbody>' +
          '<tr class="selected"><td>Invoice 2025-014</td><td>' + pill("factuur", "factuur") + "</td><td>" + pill(status, status) +
          '</td><td class="token">REG2025-028-011</td></tr></tbody></table></div>' +
          '<aside class="drawer"><div class="pfhead"><h2>Invoice 2025-014</h2></div><div class="pfbody">' +
            '<div class="follow"><p>Follow</p><div class="actions">' +
              (status === "opgemaakt"
                ? '<button class="btn primary" type="button" id="decide">Beslissing</button>'
                : '<span class="none">No creation. The invoice is ' + status + ".</span>") +
            "</div></div>" +
            '<dl class="fields"><dt>Category</dt><dd>' + pill("factuur", "factuur") + "</dd>" +
              "<dt>Status</dt><dd>" + pill(status, status) + "</dd>" +
              "<dt>Description</dt><dd>Progress invoice for the supply line.</dd></dl>" +
            "</div></aside></div>" + createFormMarkup();

      var decide = document.getElementById("decide");
      if (decide) {
        decide.onclick = function () {
          fillCreateForm({
            category: "beslissing",
            status: "definitief",
            description: "The invoice is approved.",
            reference: followsRef({ token: "REG2025-028-011", name: "Invoice 2025-014", category: "factuur", status: status }),
            onSave: function () {
              status = "goedgekeurd";
              draw();
              document.getElementById("banner").innerHTML =
                '<div class="callout ok">REG2025-028-013 records what was decided. The invoice closes to goedgekeurd, together with the registers associated with it.</div>';
            }
          });
        };
      }
    }
  }

  window.RegistersMock = { render: render };
})();
