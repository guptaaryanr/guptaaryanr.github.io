// /assets/js/explore-notes.js
(function () {
    // Explore links open a short field note first. The detailed Read page is a deliberate second step.
    const exploreNoteDialog = document.getElementById('explore-note-dialog');
    const exploreNoteTitle = document.getElementById('explore-note-title');
    const exploreNoteEyebrow = document.getElementById('explore-note-eyebrow');
    const exploreNoteBody = document.getElementById('explore-note-body');
    const exploreNoteLearn = document.getElementById('explore-note-learn');
    const exploreNoteStay = document.getElementById('explore-note-stay');
    const exploreNotes = {
        circuits: {
            eyebrow: 'Ann Arbor / EECS 314',
            title: 'Circuits',
            body: [
                'I helped teach EECS 314 at Michigan, leading discussions and a lab on RLC transients, op amps and bench instrumentation.'
            ],
            href: 'work.html?mode=read#eecs314'
        },
        quadcopters: {
            eyebrow: 'Ann Arbor / BIRDS Lab',
            title: 'Quadcopters',
            body: [
                'At BIRDS Lab, I worked on telemetry, power electronics and flight-control software for an adaptable quadcopter platform.'
            ],
            href: 'work.html?mode=read#birds-lab'
        },
        nanosatellites: {
            eyebrow: 'Ann Arbor / MiTEE',
            title: 'Nanosatellites',
            body: [
                'MiTEE studied electrodynamic tether propulsion for small satellites. I worked on thermodynamic analysis, electronics prototypes and the plasma–structures interface.'
            ],
            href: 'work.html?mode=read#mitee'
        },
        architecture: {
            eyebrow: 'Ann Arbor / computer architecture',
            title: 'Out-of-order processor',
            body: [
                'A two-way superscalar MIPS R10K-style core in SystemVerilog, with caches, a load-store queue, branch recovery, precise exceptions, baseline SMT and a visual debugger.'
            ],
            href: 'research.html?mode=read#processor-project'
        },
        embedded: {
            eyebrow: 'Ann Arbor / embedded systems',
            title: 'Embedded systems',
            body: [
                'An STM32 longboard remote and a two-robot follower system using Nucleo boards, vision, ultrasonic sensing and PID control in the final demonstration; the archived firmware uses threshold-based control.'
            ],
            href: 'research.html?mode=read#engineering-projects'
        },
        startups: {
            eyebrow: 'Ann Arbor / entrepreneurship',
            title: 'HelixCases and StartUM',
            body: [
                'HelixCases reached 550 unique participating students across 20 universities. At StartUM, I mentored an early-stage medical volunteering startup through market validation.'
            ],
            href: 'work.html?mode=read#entrepreneurship-service'
        },
        'older-builds': {
            eyebrow: 'Ann Arbor / archive',
            title: 'Earlier projects',
            body: [
                'Coursework and lab projects in embedded systems, robotics, computer architecture and satellite research.'
            ],
            href: 'research.html?mode=read#engineering-projects'
        },
        houston: {
            eyebrow: 'Houston / 2023 to 2026',
            title: 'Technip Energies',
            body: [
                'I led the molecular simulation workstream and collaborated with diffusion, heat-transfer and CFD specialists, worked in instrumentation and controls, and co-led an AI initiative across four operating centres and eight engineering functions.'
            ],
            href: 'work.html?mode=read#technip'
        },
        thermobench: {
            eyebrow: 'Featured work / scientific ML',
            title: 'ThermoBench-Consist',
            body: [
                'This benchmark checks physical consistency of learned pure-fluid equations of state on CO₂ and N₂ grids, with guardrails near critical and spinodal regions.'
            ],
            href: 'research.html?mode=read#tb-title'
        },
        trajectory: {
            eyebrow: 'Featured work / nonlinear dynamics',
            title: 'Trajectory-Only Structural Regime Detection',
            body: [
                'On FitzHugh–Nagumo and forced van der Pol benchmarks, the trajectory-derived boundaries preceded separately defined qualitative transitions. The paper includes specificity and nuisance tests.'
            ],
            href: 'research.html?mode=read#traj-title'
        },
        wavesleuth: {
            eyebrow: 'Featured work / inverse problems',
            title: 'WaveSleuth 2.0.0',
            body: [
                'Version 2.0 adds a C++20 PDE solver, discrete adjoints, CUDA, OpenMP and MPI, continuous-field inversion and repeat-survey monitoring; Devito remains an independent reference. These are synthetic benchmarks, not field-scale validation.'
            ],
            href: 'research.html?mode=read#wavesleuth-title'
        },
        costgate: {
            eyebrow: 'Featured work / evaluation tooling',
            title: 'Costgate',
            body: [
                'The real tool compares compatible runs using configurable policies for cost per valid success, token use, latency, variability and statistical significance. It produces versioned artifacts and CI verdicts.'
            ],
            href: 'research.html?mode=read#costgate-title'
        },
        hypernetwork: {
            eyebrow: 'Neural computation / completed feasibility study',
            title: 'Hypernetwork+',
            body: [
                'I found repeatable gains from fixed changes to a frozen model, but choosing a change for each problem did not reliably beat static alternatives. The completed study is available as a public research release.'
            ],
            href: 'research.html?mode=read#hypernetwork-title'
        },
        'co2-selectivity': {
            eyebrow: "Computational chemistry · Secondary investigation",
            title: "Molecular Selectivity for CO₂ Capture",
            body: ["I am investigating molecular interactions and competitive adsorption using thermodynamic estimates, electronic-structure calculations and reference-system benchmarks. Further work depends on evaluating the existing benchmark and transfer results; this is not a claim of a new capture material."],
            href: 'research.html?mode=read#co2-selectivity-title'
        },
        'ocean-identifiability': {
            eyebrow: "Geophysical fluid dynamics · Archived investigation",
            title: "Hidden-State Identifiability in Two-Layer Ocean Dynamics",
            body: ["I used controlled two-layer quasi-geostrophic simulations to investigate hidden-state nonuniqueness and perturbation-energy constraints. The observational feasibility assessment did not establish the independent measurements needed for validation."],
            href: 'research.html?mode=read#ocean-identifiability-title'
        },
        'measurement-compiler': {
            eyebrow: "Scientific software · Archived research prototype",
            title: "Measurement Compiler",
            body: ["I developed a scientific planning and execution framework for physical measurement, incorporating dimensional constraints, uncertainty, provenance, evidence admissibility and automated repair. Bounded synthetic workflows were demonstrated through a Python SDK and local application prototype. General-purpose and physical-device validation were not established; the prototype is unreleased."],
            href: 'research.html?mode=read#measurement-compiler-title'
        },
        anemos: {
            eyebrow: 'Mechanical engineering / released CAD',
            title: 'ANEMOS 1.0',
            body: ['A wind-powered mechanical directional memory. The redesigned FreeCAD assembly has 57 modelled parts, editable CAD and engineering drawings. Physical testing and calibration are pending.'],
            href: 'research.html?mode=read#anemos-title'
        },
        'mixture-moments': {
            eyebrow: 'Computational thermodynamics / arXiv submission',
            title: 'Beyond the Averaged Potential',
            body: ['This investigation evaluates reusable reference-ensemble moments for mixture correlation free energies against simulation-derived thermodynamic references. Submitted to arXiv; public posting pending.'],
            href: 'research.html?mode=read#mixture-moments-title'
        },
        herath: {
            eyebrow: 'Computer vision and physics / completed synthetic research demonstrator',
            title: 'Herath',
            body: ['An offline synthetic-data research demonstrator integrating image-based detection, calibrated multi-view reconstruction, physics forecasting, uncertainty and abstention. Validated on synthetic data; empirical cricket validation pending.'],
            href: 'research.html?mode=read#herath-title'
        },
        'stellar-stream': {
            eyebrow: 'Ongoing collaborative research / unpublished',
            title: 'Physics-aware stellar tidal-stream recovery',
            body: ['Investigating faint stellar tidal streams under Galactic cirrus contamination and detection bias. The collaborative investigation is ongoing; no validated results are claimed.'],
            href: 'research.html?mode=read#stellar-stream-title'
        },
        'rotating-equipment': {
            eyebrow: 'Ongoing collaborative research / unpublished',
            title: 'Unsupervised rotating-equipment anomaly detection',
            body: ['Investigating vibration-based condition monitoring using unsupervised learning and spectral approaches. The collaborative investigation is ongoing; no validated results are claimed.'],
            href: 'research.html?mode=read#rotating-equipment-title'
        },
        archive: {
            eyebrow: 'Off trail / archive',
            title: 'Engineering archive',
            body: [
                'The research archive includes the longboard remote, follower robots and out-of-order processor.'
            ],
            href: 'research.html?mode=read#engineering-projects'
        }
    };

    function closeExploreNote() {
        if (exploreNoteDialog?.open) exploreNoteDialog.close();
    }

    if (exploreNoteDialog && exploreNoteTitle && exploreNoteBody && exploreNoteLearn) {
        document.querySelectorAll('.explore-layer a[data-explore-key]').forEach(link => {
            link.addEventListener('click', event => {
                if (document.body.dataset.siteMode !== 'explore') return;

                // Preserve modified clicks, new-tab behaviour and downloads.
                if (
                    event.defaultPrevented ||
                    event.button !== 0 ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey ||
                    link.hasAttribute('download') ||
                    (link.target && link.target !== '_self')
                ) return;

                const note = exploreNotes[link.dataset.exploreKey];
                if (!note) return;
                event.preventDefault();
                exploreNoteEyebrow.textContent = note.eyebrow || 'Field note';
                exploreNoteTitle.textContent = note.title;
                exploreNoteBody.replaceChildren(...note.body.map(text => {
                    const p = document.createElement('p');
                    p.textContent = text;
                    return p;
                }));
                exploreNoteLearn.href = note.href || link.href;
                exploreNoteDialog.showModal();
            });
        });
        exploreNoteStay?.addEventListener('click', closeExploreNote);
        exploreNoteDialog.addEventListener('click', event => {
            if (event.target === exploreNoteDialog) closeExploreNote();
        });
        window.addEventListener('site-mode-change', closeExploreNote);
    }


})();
