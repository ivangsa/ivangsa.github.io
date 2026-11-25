---
title: "Three pillars: Behaviour Validation in the age of agentic engineering"
summary: "Unit and contract tests validate the pieces, not the business process. When an agent writes the behaviour, the code and the tests, we validate consistency, not correctness. How to shift behaviour validation left, before the agentic loop starts: Specification by Example, Acceptance TDD, property-based testing and validation in production."
date: 2026-11-21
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

Validating the behaviour of a business process is particularly difficult when it spans multiple services, each with its own data, interfaces and transactional boundaries.

Unit tests validate individual business rules. Contract tests validate the boundaries between components. Neither necessarily validates the outcome of the business process as a whole.

In agentic development, there is an additional problem. When the same agent determines the expected behaviour, implements it and generates the tests, we risk validating the consistency of the implementation rather than its correctness.

This is the *test oracle problem*: how do we determine whether the observed behaviour of a system is correct, independently of its implementation?

The objective of Behaviour Validation as a pillar of agentic engineering is to shift this responsibility left, into the specification process, before the automated agentic development loop starts.

![Behaviour Validation: a worker builds the validation gate from the specification, and the same gate checks the output of the agent at the end of the line.](/assets/articles/sdd/three-pillars-behaviour-validation-featured.webp)

## The problem with environments and test data

Validating a business process requires four elements:

- An execution environment.
- A known initial state.
- A set of inputs or operations.
- A definition of the expected observable behaviour.

Establishing the initial state is particularly challenging in distributed systems, where the state of a business process is spread across multiple services and databases.

There are two common approaches.

**Controlled environments and test data.** We prepare the initial state for each scenario and reset it between executions. This requires fixtures, input payloads and assertions, all of which have some dependency on the implementation: database schemas, API contracts and mechanisms for observing the results.

Generating these artefacts with an agent is relatively inexpensive. However, if their expected values are derived from the implementation rather than from an independent specification, they provide limited evidence of correctness.

**Production-like environments with existing data.** Instead of preparing fixtures, we either execute a sequence of business operations to reach the required state or search the existing data for entities already in that state.

The first approach requires additional orchestration and validation of intermediate results. The second makes reproducibility difficult and depends on the availability of suitable data.

There is no generic solution to environment and test data management. However, we can separate behaviour validation into three problems:

- Defining and agreeing on the expected behaviour.
- Making that agreement executable and enforcing it during implementation.
- Exploring scenarios beyond those explicitly specified.

There are established engineering practices that address each of these problems.

## Specification by Example

Specification by Example uses concrete scenarios to establish a shared understanding of expected business behaviour between domain experts and engineers.

Each example defines:

- The initial state of the system.
- An operation or sequence of operations.
- The expected observable outcomes.

For an order cancellation process, a set of examples might look like this:

| Initial state | Operation | Expected outcome |
|---|---|---|
| Paid order, stock reserved | Cancel order | Full refund, stock released |
| Payment authorised but not captured | Cancel order | Authorisation voided, stock released |
| Order already shipped | Cancel order | Cancellation rejected |
| Order already cancelled | Repeat cancellation | No additional refund or stock release |

These examples can be defined at the domain level, independently of the implementation details required to execute them.

Where API and event contracts are already part of the specification, examples can also be expressed directly as structured data: API requests, incoming messages, expected outgoing messages and expected observable state changes.

This opens the possibility of separating the domain-specific examples from a generic execution infrastructure that interacts with HTTP APIs, message brokers and, where necessary, databases.

The choice of format is secondary. Gherkin, structured YAML or JSON, domain-specific languages and well-structured acceptance tests are all possible representations.

The important characteristics in an agentic development process are:

- Examples are defined and reviewed before implementation.
- Agents can propose scenarios and identify missing cases.
- Domain experts or authorised reviewers determine the expected outcomes.
- Approved examples are versioned and protected from unreviewed modifications.

The expected outcome must come from the specification, not from executing the implementation and recording its results.

An open problem is how to make the review process effective, ensuring that reviewers understand the behaviour they are approving and that their approval corresponds to an identifiable version of the specification.

## Acceptance Test-Driven Development

Acceptance Test-Driven Development (ATDD) turns the agreed business behaviour into executable acceptance criteria before implementation.

Acceptance tests constitute the outer development loop. Within that loop, developers or agents can use conventional TDD cycles to implement individual components.

The acceptance suite should cover the relevant branches of the business process, including alternative flows, rejection scenarios and failure conditions.

In an agentic development workflow:

1. Define and approve the expected business behaviour.
2. Generate the executable acceptance tests and the necessary test infrastructure.
3. Establish that the tests fail for the expected reasons before implementing the missing behaviour.
4. Establish a versioned validation baseline.
5. Allow the autonomous agentic loop to implement and iterate against that baseline.
6. Require successful validation before integrating the implementation.

The acceptance criteria must remain outside the control of the implementing agent. Changes to expected behaviour should go through a separate specification review process.

This does not mean that humans need to write the test implementation, fixtures or adapters manually. Agents can generate these artefacts from the approved specification. The distinction is between implementing a validation mechanism and deciding what constitutes a correct result.

### Validating the validation

An acceptance test passing does not necessarily demonstrate that it would detect a violation of the business rule it is intended to protect.

Mutation testing and deliberate fault injection can provide additional evidence.

For example, we can introduce specific defects into an order cancellation implementation:

- Omit the refund.
- Release the reserved stock twice.
- Allow cancellation after shipment.
- Process a duplicate cancellation as a new operation.

The corresponding acceptance tests should detect these defects.

This validates not only the assertions but also the infrastructure connecting the initial state, the execution of the operation and the observation of its results.

The approved specification and acceptance suite can be protected through repository permissions, isolated validation environments and mandatory CI checks. The agent can execute the validation but cannot silently weaken it.

This is the validation gate that needs to be established before the autonomous implementation loop.

## Property-based testing

Specification by Example and ATDD are limited by the scenarios explicitly identified during specification.

Property-based testing complements these techniques by defining properties that must hold across a range of inputs, states and sequences of operations.

At the business process level, these properties can be derived from domain invariants:

- Available stock must never become negative.
- The total refunded amount must never exceed the captured payment amount.
- Repeated processing of the same cancellation must not produce additional refunds.
- Paid orders must eventually be shipped or refunded within the agreed business constraints.

Unlike example-based testing, property-based testing does not require an explicit expected result for every generated input. It requires a property against which the observed result can be evaluated.

### Stateful property-based testing

Stateful property-based testing is particularly relevant to business processes.

Instead of generating isolated input values, the testing framework generates sequences of business operations that drive the system through different states.

For example:

- Create orders.
- Reserve inventory.
- Authorise and capture payments.
- Cancel orders.
- Deliver duplicate messages.
- Process refunds.

The framework evaluates the applicable properties throughout or after the execution of these sequences.

When a violation is detected, shrinking can reduce the generated sequence to a smaller counterexample that reproduces the failure.

This approach partially addresses the test data problem. Rather than preparing database fixtures for every possible intermediate state, the system reaches those states through its own operations.

It still requires a controlled initial environment, mechanisms for resetting state, valid operation generators and reliable observation of results.

Concurrency and distributed failure scenarios also require explicit attention. Generating sequential operations does not automatically exercise race conditions, overlapping transactions, message reordering or partial failures.

For reproducibility, failing sequences, random seeds and relevant execution conditions should be captured.

### Independent property definitions

Properties should be derived from the agreed domain rules rather than inferred from the implementation.

One possible approach is to use a separate agent to generate property-based tests from the specification, without access to the implementation being validated.

Each property should be traceable to an approved business rule or invariant.

Using separate agents does not guarantee independence, but restricting their inputs and responsibilities reduces the risk of reproducing implementation assumptions in the validation.

There is also a connection with [Formal Verification](/articles/three-pillars-formal-verification/). Properties verified against a formal model can, where applicable, be translated into executable properties against the running implementation.

Formal verification explores the correctness of the model. Property-based testing provides empirical evidence about the behaviour of its implementation.

## Testing in production

Pre-production validation has inherent limitations. Test environments cannot fully reproduce production data, traffic patterns, operational history, integrations and failure conditions.

Production provides an additional source of evidence about the correctness of business behaviour.

Some of the invariants defined during specification can be continuously evaluated against production data.

For example:

- Orders paid more than an agreed number of hours ago without shipment or refund.
- Payments with a total refunded amount greater than the captured amount.
- Cancelled orders with inventory reservations that have not been released.
- Business processes that remain in intermediate states beyond their expected completion time.

These validations can be implemented through reconciliation jobs, event stream processing, database queries or business-level monitoring.

Other complementary techniques include synthetic transactions, canary deployments, progressive rollouts and shadow traffic.

Their applicability depends on the ability to isolate side effects, protect customer data, prevent unintended financial transactions and stop or roll back faulty behaviour.

Production validation does not replace pre-production validation. It provides evidence under conditions that cannot be fully anticipated or reproduced during development.

Violations detected in production can also be incorporated into the specification as additional examples, invariants or regression scenarios.

## Shifting behaviour validation left

Specification by Example, Acceptance TDD and Property-based Testing address different aspects of the same problem.

| Technique | Responsibility |
|---|---|
| Specification by Example | Establish the expected business behaviour. |
| Acceptance TDD | Make the agreed behaviour executable and enforce it during implementation. |
| Property-based Testing | Explore states and scenarios beyond the explicitly specified examples. |
| Production validation | Detect violations under real operational conditions. |

The objective is not necessarily to write all the tests manually before implementation. It is to establish an independent definition of correctness and the mechanisms required to validate it before delegating implementation to an autonomous agentic loop.

The specification, examples and properties constitute the validation baseline. Agents can generate the execution infrastructure and iterate on the implementation against that baseline.

Changes to the baseline remain part of the human-in-the-loop specification process.

The practical problems of environment management, test data generation and state observability remain. Their solutions will depend on the architecture and characteristics of each system.

What should remain constant is the independence of the test oracle from the implementation it validates.
