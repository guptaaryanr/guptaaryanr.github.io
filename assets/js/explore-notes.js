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
                'An STM32 longboard remote and a two-robot follower system using Nucleo boards, vision, ultrasonic sensing and PID control.'
            ],
            href: 'research.html?mode=read#engineering-projects'
        },
        startups: {
            eyebrow: 'Ann Arbor / entrepreneurship',
            title: 'HelixCases and StartUM',
            body: [
                'HelixCases reached more than 550 students at 20 universities. At StartUM, I mentored an early-stage medical volunteering startup through market validation.'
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
                'My work included linking molecular simulations to diffusion and CFD models, instrumentation and controls, and co-leading an AI initiative across four operating centres and eight engineering functions.'
            ],
            href: 'work.html?mode=read#technip'
        },
        thermobench: {
            eyebrow: 'Featured work / scientific ML',
            title: 'ThermoBench-Consist',
            body: [
                'The motivating GNN/VLE study involved a mixture. This benchmark instead checks pure-fluid equations of state on CO₂ and N₂ grids, with guardrails near critical and spinodal regions.'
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
            title: 'WaveSleuth-Devito',
            body: [
                'The v1.0.0 release includes acquisition geometries, constrained inversion baselines, blind challenges, active sensing and reproducible scoring. It is a constant-density acoustic testbed, not a field-scale imaging system.'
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
                'I tested whether a frozen neural model could be reconfigured to improve its computations, without training the proposed full organiser.',
                'Across 15,240 fixed evaluations I found repeatable static improvements and reproducible response relationships, but no reliable dynamic advantage over strong static alternatives. I closed the architecture investigation and released the research code, numerical evidence and technical reports as v1.0.0.'
            ],
            href: 'research.html?mode=read#hypernetwork-title'
        },
        'co2-selectivity': {
            eyebrow: "Computational chemistry · Ongoing",
            title: "Molecular Selectivity for CO₂ Capture",
            body: ["I am investigating molecular interactions and competitive adsorption using thermodynamic estimates, electronic-structure calculations and reference-system benchmarks. This is ongoing research, not a claim of a new capture material."],
            href: 'research.html?mode=read#co2-selectivity-title'
        },
        'ocean-identifiability': {
            eyebrow: "Geophysical fluid dynamics · Unpublished",
            title: "Hidden-State Identifiability in Two-Layer Ocean Dynamics",
            body: ["I used controlled two-layer quasi-geostrophic simulations to investigate hidden-state nonuniqueness and perturbation-energy constraints. The observational feasibility assessment did not establish the independent measurements needed for validation."],
            href: 'research.html?mode=read#ocean-identifiability-title'
        },
        'measurement-compiler': {
            eyebrow: "Scientific software · Unreleased research prototype",
            title: "Measurement Compiler",
            body: ["I built a research system for evaluating physical measurement procedures, with a local application prototype and structured evaluation workflows. It is not a released product or a general-purpose validated measurement instrument."],
            href: 'research.html?mode=read#measurement-compiler-title'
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
