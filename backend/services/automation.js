const { db } = require('../config/database');

const rules = new Map();

function addRule(name, config) {
  rules.set(name, config);
}

function getRules() {
  return Array.from(rules.entries()).map(([name, config]) => ({ name, ...config }));
}

function getRule(name) {
  return rules.get(name);
}

function evaluateTrigger(triggerType, context) {
  const { event, schedule, condition } = context;

  if (triggerType === 'event') {
    return event && condition ? evaluateCondition(condition, event) : true;
  }
  if (triggerType === 'schedule') {
    return schedule === 'immediate' || schedule === 'now';
  }
  return false;
}

function evaluateCondition(condition, event) {
  if (!condition || !condition.field) return true;
  const actual = event[condition.field];
  const expected = condition.value;
  switch (condition.operator) {
    case 'eq': return actual === expected;
    case 'neq': return actual !== expected;
    case 'gt': return actual > expected;
    case 'lt': return actual < expected;
    case 'contains': return String(actual).includes(expected);
    default: return true;
  }
}

function getActionsForRule(ruleName) {
  const rule = rules.get(ruleName);
  return rule ? rule.actions : [];
}

module.exports = { addRule, getRules, getRule, evaluateTrigger, getActionsForRule };
