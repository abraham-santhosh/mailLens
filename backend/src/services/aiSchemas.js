const string = { type: "string" };
const strings = { type: "array", items: string };
const choice = (...values) => ({ type: "string", enum: values });
const list = items => ({ type: "array", items });
const object = properties => ({
  type: "object", properties, required: Object.keys(properties), additionalProperties: false,
});

export const insightsSchema = object({
  summary: string,
  priority: choice("high", "normal", "low"),
  priorityReason: string,
  sentiment: choice("positive", "neutral", "negative", "mixed"),
  sentimentReason: string,
  actions: list(object({
    task: string,
    deadline: { type: ["string", "null"] },
    sourceId: string,
  })),
});
export const previewsSchema = object({ emails: list(object({ id: string, insights: insightsSchema })) });
export const replySchema = object({ reply: string });
export const searchSchema = object({ query: string });
export const answerSchema = object({ answer: string, sourceIds: strings });
export const briefingSchema = object({ overview: string, sourceIds: strings });
