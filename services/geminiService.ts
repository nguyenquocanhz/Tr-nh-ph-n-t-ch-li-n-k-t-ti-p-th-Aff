import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ProductAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    productName: {
      type: Type.STRING,
      description: "A catchy and marketable name for the product.",
    },
    description: {
      type: Type.STRING,
      description: "A compelling, short description of the product.",
    },
    keyFeatures: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: "A list of 3-5 key features of the product.",
    },
  },
  required: ["productName", "description", "keyFeatures"],
};

export async function analyzeProduct(productUrl: string): Promise<ProductAnalysis> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: `Analyze the product from the following URL and generate a product name, description, and key features. Product URL: ${productUrl}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: analysisSchema,
    },
  });

  const text = response.text.trim();
  try {
    const analysis: ProductAnalysis = JSON.parse(text);
    return analysis;
  } catch (error) {
    console.error("Error parsing product analysis JSON:", error);
    throw new Error("Failed to parse product analysis from model response.");
  }
}

export async function generateVideoScript(analysis: ProductAnalysis): Promise<string> {
  const prompt = `Dựa trên phân tích sản phẩm sau đây, hãy viết một kịch bản video quảng cáo ngắn gọn, hấp dẫn, và mạnh mẽ trong khoảng 15-20 từ bằng tiếng Việt. Tập trung vào lợi ích chính.
  
  Tên sản phẩm: ${analysis.productName}
  Mô tả: ${analysis.description}
  Tính năng chính: ${analysis.keyFeatures.join(', ')}
  
  Kịch bản video:`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
  });

  return response.text;
}

export async function generateVideo(script: string, imageBase64: string): Promise<string> {
    // Per guidelines, create a new instance right before the Veo call
    const videoAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // Remove the data URL prefix "data:image/png;base64,"
    const base64Data = imageBase64.split(',')[1];

    let operation = await videoAI.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: script,
        image: {
            imageBytes: base64Data,
            mimeType: 'image/png',
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: '16:9'
        }
    });

    // Poll for the result
    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await videoAI.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Không thể lấy được link tải video.");
    }
    
    // The downloadLink requires the API key to be appended
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!response.ok) {
        const errorBody = await response.text();
        console.error("Video download failed:", errorBody);
        // Check for specific Veo key error
        if (errorBody.includes("Requested entity was not found")) {
             throw new Error("Requested entity was not found. Your API key might be invalid or expired.");
        }
        throw new Error(`Tải video thất bại: ${response.statusText}`);
    }

    const videoBlob = await response.blob();
    const videoUrl = URL.createObjectURL(videoBlob);
    return videoUrl;
}
