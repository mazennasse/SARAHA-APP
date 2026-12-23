import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMessageContent, isPositiveFeedback } from "../src/common/services/content-moderation.service.js";

test("allows ordinary feedback", () => {
    assert.equal(analyzeMessageContent("Thank you for your help").isAllowed, true);
});

test("flags explicit threats for moderation", () => {
    const result = analyzeMessageContent("I will hurt you");
    assert.equal(result.isAllowed, false);
    assert.equal(result.category, "potential_harassment");
});

test("flags common spam patterns", () => {
    assert.equal(analyzeMessageContent("Claim your prize").category, "potential_spam");
});

test("positive feedback mode requires positive language without detected insults", () => {
    assert.equal(isPositiveFeedback("Thanks, you are amazing"), true);
    assert.equal(isPositiveFeedback("You are awful"), false);
});

test("recognizes common Arabic harassment patterns", () => {
    assert.equal(analyzeMessageContent("هقتلك").category, "potential_harassment");
});

test("recognizes positive Arabic feedback", () => {
    assert.equal(isPositiveFeedback("شكرا، شغلك رائع"), true);
});
