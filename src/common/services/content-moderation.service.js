/**
 * Lightweight, deterministic content-safety checks.
 * This is intentionally a heuristic rules engine, not an LLM or a claim of AI accuracy.
 * Keep the rules centralized so a provider-backed moderation adapter can replace it later.
 */
const HARASSMENT_PATTERNS = [
    /\b(i will|i'm going to|im going to) (hurt|kill|attack) you\b/i,
    /\b(kill yourself|go die)\b/i,
    /\b(i know where you live)\b/i,
    /\b(i will|i'm going to|im going to) find you\b/i,
    /\b(send|share|publish) (your )?(private|intimate) photos\b/i,
    /(هقتلك|هأذيك|هاذيك|هضربك|روح موت|انتحر|عارف انت ساكن فين|هنشر صورك الخاصة)/i
];

const SPAM_PATTERNS = [
    /(https?:\/\/\S+\s*){3,}/i,
    /(.)\1{12,}/i,
    /\b(earn money fast|claim your prize|click this link now)\b/i,
    /(اكسب فلوس بسرعة|مبروك كسبت|اضغط هنا للفوز|اربح الآن)/i
];

export const analyzeMessageContent = (content = "") => {
    const normalizedContent = String(content).trim();
    const harassmentDetected = HARASSMENT_PATTERNS.some((pattern) => pattern.test(normalizedContent));
    const spamDetected = SPAM_PATTERNS.some((pattern) => pattern.test(normalizedContent));

    return {
        isAllowed: !harassmentDetected && !spamDetected,
        category: harassmentDetected ? "potential_harassment" : spamDetected ? "potential_spam" : "safe",
        confidence: harassmentDetected || spamDetected ? "rule_match" : "unclassified",
        requiresReview: harassmentDetected || spamDetected
    };
};

export const isPositiveFeedback = (content = "") => {
    const positiveTerms = /\b(thank you|thanks|great|good|love|appreciate|helpful|kind|awesome|excellent|amazing)\b|شكرا|شكرًا|تسلم|ممتاز|رائع|جميل|مفيد|مبدع|بحب/i;
    const negativeTerms = /\b(hate|stupid|idiot|ugly|awful|terrible|worthless|shut up)\b|غبي|حقير|قذر|وحش|سيء|تافه/i;
    return positiveTerms.test(content) && !negativeTerms.test(content);
};
