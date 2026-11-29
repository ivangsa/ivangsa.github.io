---
title: "Three pillars: Behaviour Validation in the age of agentic engineering"
summary: "As the cost of producing software approaches zero, the challenge is defining the oracle before the implementation starts. This post is about shifting behaviour validation left, before the agentic loop starts, so that verifying the output doesn't become the new human bottleneck."
date: 2026-11-26
tags:
  - zenwave
  - architecture
  - testing
  - ai
  - sbe
featuredImage: assets/articles/sdd/three-pillars-behaviour-validation-featured.webp
featuredImageAlt: "Three pillars: Behaviour Validation. A worker builds a validation gate shaped from a board listing Spec by Example, Acceptance TDD and Property Based Testing, and the same gate stands at the end of the robot's conveyor belt, passing checked pieces and sending failing ones to the bin."
readingTime: "9 min read"
lang: en
draft: true
featured: false
---

This is the third pillar of [the three pillars of agentic engineering](/articles/three-pillars-of-agentic-engineering/): validating the result.

The objective of Behaviour Validation as a pillar of agentic engineering is to **shift this responsibility left**, into the specification process, before the automated agentic development loop starts.

The premise of agentic engineering is to prepare the conditions for autonomy upfront: once the agentic loop starts, the agent should be able to work without a human checking every step. Part of those conditions is the specification of what to build. The other part, often overlooked, is how we will know it was built correctly.

That definition of correctness is called **The Oracle** and has to be in place before the agentic loop starts. If the implementer writes the tests and the code from the same specification, we risk validating the consistency of the implementation rather than its correctness

Using two independent processes, one for writing the tests and another for writing the implementation, both derived from the same spec, can help. The test writer does not see the code, so it cannot simply record what the code does. But it is not enough. An agent is still deciding what the expected outcome is, and it does not remove the need for a human eviewing every generated test. It just moves the human bottleneck to the verficication processs, which is what we are trying to avoid.


This is **the test oracle problem**: how do we determine whether the observed behaviour of a system is correct, independently of its implementation? And with agents, if we want to run long autonomous loops, we need that answer before the implementation starts.

As the cost of producing software approaches zero, the challenge is defining the oracle before the implementation starts, so its validation can run without a human in the loop.

## The Verification Contract

The Verification Contract is a term coined by Sion and April in [Who Verifies the Builder?](https://arxiv.org/abs/2610.28667) (2026), as a contract "stating what must be demonstrated before release".

As Sion and April define it, a Verification Contract is:

- a list of **falsifiable guarantees** per requirement
- written in natural language, and approved by a human
- stating **which techniques and evidence** are required to support each guarantee

It defines what must be demonstrated before release, the evidence required, and the techniques to gather that evidence and assemble an Assurance Report.

Sion and April separate an assurance plane from a build plane. In Phase A, a verifier receives the specification and the approved contract, but not the implementation, and produces executable properties, invariants, forbidden scenarios and example-based acceptance tests for each guarantee. These are frozen before Phase B starts. I call this product of Phase A the **Executable Verification Contract**. In Phase B, with the implementation visible, techniques like mutation testing and fuzzing gather the rest of the evidence.

![Assurance plane and build plane, from Sion and April (2026), Fig. 1](/assets/articles/who-verifies-the-builder-assurance-build-planes.png)
*Source: Sion and April, [Who Verifies the Builder?](https://arxiv.org/abs/2610.28667) (2026), Fig. 1 (redrawn).*

In the two loops:

- The Verification Contract and the Executable Verification Contract belong to the human in the loop, or to a small loop just before the agentic loop. Phase A is human work, assisted by AI. Ambiguities found while writing the Executable Verification Contract are closed in the specification, with the human present.
- Phase B runs inside the away-from-keyboard loop, which ends with the Assurance Report.
- The Assurance Report points to each guarantee in the Verification Contract, and the Verification Contract points to the requirements, the domain model and the ADRs. The human release decision is taken on that report.

The chain is: requirements and specification → Verification Contract (what must be demonstrated) → Executable Verification Contract (how it is checked, frozen) → Assurance Report (the evidence).

Changes to the Verification Contract or the Executable Verification Contract go back to the specification and to human review, never through the implementing agent.

![Human in the loop, baseline and away-from-keyboard loop: the Verification Contract and the Executable Verification Contract are produced in the human in the loop, frozen in an approved baseline, and used read-only by the agents, whose Phase B produces the Assurance Report](/assets/articles/behaviour-validation-hitl-baseline-afk.webp)

## The problem with environments and test data

Validating a business process requires four elements:

- An execution environment.
- A known initial state (*given*).
- A set of inputs or operations (*when*).
- A definition of the expected observable behaviour (*then*, the oracle).

Establishing the initial state is particularly challenging in distributed systems, where the state of a business process is spread across multiple services and databases.

Validating business processes across distributed systems has always been challenging. When implementation took weeks, there was time to prepare environments and find suitable test data. Agents work in hours, on their own and in parallel. Nobody is there to hand them a test account, and their test runs can collide with each other.

There are two separate decisions here: what kind of environment we run on, and where the initial state comes from.

The environment can be **ephemeral**, created for each run and thrown away afterwards, or **shared**, like a staging or production environment that lives on between runs.

The initial state can come from three places:

- **Inserted.** We load fixtures directly into the databases. It is fast and reproducible, but it bypasses the system's own rules, so we can end up testing states the system could never reach. And keeping inserted data consistent across several services is fragile.
- **Built.** We execute the business operations needed to reach the state: create the order, authorise the payment, reserve the stock. Every state is reachable by construction, but it is slower, and every step in the chain is one more thing that can fail before the test even starts.
- **Searched.** In a shared environment, we look for entities already in the state we need. It is the most realistic, but it is hard to reproduce and depends on suitable data existing. The specification also has to say not only what we are looking for, but how to find it.

<div class="table-full">

| Initial state | Ephemeral environment | Shared environment |
|---|---|---|
| Inserted | Common, risk of unreachable states | Fragile, runs collide with each other |
| Built | Reachable states, slower | Viable with unique IDs per run |
| Searched | Not applicable | Realistic, hard to reproduce |

</div>

Whichever combination we choose, every scenario has three parts to specify:

- The *given*: inserted, built or searched.
- The *when*: inputs depend on the given and have to be parametrised. IDs and dates especially, so runs do not collide and time-dependent rules can be tested.
- The *then*: the oracle.

The given and the when are an engineering problem. Agents are good at generating fixtures, setup sequences and test infrastructure. The then is different: if the expected values are derived from the implementation rather than from an independent specification, the test provides little evidence of correctness.

The given and the when can be delegated. The then cannot. It is the Executable Verification Contract, defined before the agentic loop starts, which agents can run without deciding what the correct result is.

## The Executable Verification Contract

The Executable Verification Contract combines two techniques:

- **Examples**, from Specification by Example: given / when / then with concrete data. The then is an expected value.
- **Invariants**, from property-based testing: properties that must hold for any input or sequence of operations. The then is a property.

For business processes across distributed systems, each example also needs a concrete given and when: how the initial state is inserted, built or found, and which inputs are parametrised.

### Examples: Specification by Example

Specification by Example uses concrete scenarios to establish a shared understanding of expected business behaviour between domain experts and engineers.

For an order cancellation process, a set of examples might look like this:

| Initial state (*given*) | Operation (*when*) | Expected outcome (*then*) |
|---|---|---|
| Paid order, stock reserved | Cancel order | Full refund, stock released |
| Payment authorised but not captured | Cancel order | Authorisation voided, stock released |
| Order already shipped | Cancel order | Cancellation rejected |
| Order already cancelled | Repeat cancellation | No additional refund or stock release |

These examples are defined at the domain level, independently of the implementation details required to execute them.

Where API and event contracts are already part of the specification, examples can also be expressed as structured data: API requests, incoming messages, expected outgoing messages and expected observable state changes. This separates the domain-specific examples from a generic execution infrastructure that talks to HTTP APIs, message brokers and, where necessary, databases. The format itself (Gherkin, YAML, a DSL) is secondary.

Agents can propose scenarios and identify missing cases. Domain experts or authorised reviewers decide the expected outcomes. The expected outcome must come from the specification, not from executing the implementation and recording its results.

### Invariants: property-based testing

Examples are limited to the scenarios someone thought of. Property-based testing complements them with properties that must hold across a range of inputs, states and sequences of operations.

At the business process level, these properties come from domain invariants:

- Available stock must never become negative.
- The total refunded amount must never exceed the captured payment amount.
- Repeated processing of the same cancellation must not produce additional refunds.
- Paid orders must eventually be shipped or refunded within the agreed business constraints.

An invariant does not need an expected result for every input. It needs a property against which the observed result can be evaluated.

Stateful property-based testing is particularly relevant to business processes. The framework generates sequences of business operations (create orders, reserve inventory, capture payments, cancel, deliver duplicate messages) and checks the invariants along the way. When a violation is found, shrinking reduces the sequence to a minimal counterexample.

This also partially addresses the *given* problem: instead of inserting fixtures for every intermediate state, the system reaches those states through its own operations. It still needs a controlled initial environment and reliable observation of results, and sequential generation does not exercise race conditions or message reordering on its own.

Each property should be traceable to an approved business rule. The same invariants can be checked against the model with [Formal Verification](/articles/three-pillars-formal-verification/), against the implementation with property-based tests, and later against production.

## Freezing the Executable Verification Contract before the loop

Acceptance Test-Driven Development (ATDD) turns the Verification Contract into an Executable Verification Contract before implementation. Acceptance tests are the outer loop; inside it, agents can use conventional TDD cycles for individual components.

In an agentic development workflow:

1. Define and approve the Verification Contract.
2. Generate the Executable Verification Contract (acceptance tests, properties) and the necessary test infrastructure.
3. Establish that the tests fail for the expected reasons.
4. Freeze the Executable Verification Contract as part of a versioned validation baseline.
5. Let the autonomous loop implement and iterate against that baseline.
6. Require successful validation before integrating the implementation.

Steps 1 to 4 happen before the agentic loop. Steps 5 and 6 happen away from keyboard.

This does not mean humans write the tests, fixtures or adapters. Agents can generate them from the approved contract. The distinction is between implementing a validation mechanism and deciding what counts as a correct result.

The Executable Verification Contract must remain outside the control of the implementing agent. They can be protected through repository permissions, isolated validation environments and mandatory CI checks. The agent can run the validation but cannot silently weaken it.

## Trusting the tests without reviewing each one

If agents generate the tests, we are back to the problem from the introduction: someone has to check that the tests really enforce the contract, and a human reviewing every generated test is the bottleneck we are trying to avoid.

A passing test does not show that it would detect a violation of the rule it protects. Mutation testing and deliberate fault injection can. For the order cancellation, we introduce specific defects:

- Omit the refund.
- Release the reserved stock twice.
- Allow cancellation after shipment.
- Process a duplicate cancellation as a new operation.

The acceptance tests should catch every one of them. This checks the assertions, and also the infrastructure connecting the initial state, the operation and the observation of the result.

The human reviews the Verification Contract. Mutation testing provides the evidence that the Executable Verification Contract enforces it.

## Production as feedback

Pre-production validation cannot reproduce production data, traffic, history and failures. The invariants in the Executable Verification Contract can keep running there, through reconciliation jobs, event stream processing or business-level monitoring:

- Payments with a total refunded amount greater than the captured amount.
- Cancelled orders with inventory reservations that were never released.
- Business processes stuck in intermediate states beyond their expected completion time.

Production validation does not replace the Executable Verification Contract. Its violations feed back into the Verification Contract and the Executable Verification Contract as new guarantees, examples, invariants or regression scenarios.

## Open problems

The objective is not to write all the tests by hand before implementation. It is to have an independent definition of correctness, and the mechanisms to check it, before delegating implementation to an autonomous loop.

| Technique | Role |
|---|---|
| Specification by Example | Examples in the Executable Verification Contract: the expected outcome for concrete scenarios. |
| Property-based Testing | Invariants in the Executable Verification Contract: properties that hold beyond the examples. |
| Acceptance TDD | Turns the Verification Contract into a frozen Executable Verification Contract before the loop. |
| Mutation testing | Evidence that the Executable Verification Contract enforces the Verification Contract. |
| Production validation | Feeds new guarantees, examples and invariants back before the next loop. |

Two problems remain open. The first is how to write the oracle when the result cannot be observed through an API response or an emitted event, and the assertion needs to know the implementation. The second is how to make the review effective, so that approving the Verification Contract means understanding it, and the approval corresponds to an identifiable version of the specification. Their solutions will depend on the architecture of each system.

What should remain constant is the independence of the test oracle from the implementation it validates.
