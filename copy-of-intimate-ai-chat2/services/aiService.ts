
import { GoogleGenAI, Chat, Type } from "@google/genai";
import { DEFAULT_PERSONA, EXPANSION_PACKS } from '../constants';
import { AppSettings } from "../types";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

let chat: Chat | null = null;

export function initializeChat(settings: AppSettings) {
    let systemInstruction = settings.persona || DEFAULT_PERSONA;

    const activePacks = Object.keys(settings.expansionPacks || {}).filter(key => settings.expansionPacks[key]);
    if (activePacks.length > 0) {
        systemInstruction += '\n\n### Active Scenario Expansions ###\n';
        activePacks.forEach(pack => {
            if (EXPANSION_PACKS[pack]) {
                 systemInstruction += `- ${EXPANSION_PACKS[pack].prompt}\n`;
            }
        });
    }

    if (settings.userProfile && settings.userProfile.trim()) {
        systemInstruction += `\n\n### Important User Information & Preferences ###\n${settings.userProfile}`;
    }

    chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction,
      },
    });
}


const intentSchema = {
    type: Type.OBJECT,
    properties: {
        action: {
            type: Type.STRING,
            enum: ['chat', 'generate_image'],
            description: 'The determined action based on user input.',
        },
        imagePrompt: {
            type: Type.STRING,
            description: "If action is 'generate_image', this is the detailed, photorealistic, and artistic prompt for the image model, based on the AI's persona. This should be null if the action is 'chat'.",
        },
    },
    required: ['action'],
};

const imageDecisionSchema = {
    type: Type.OBJECT,
    properties: {
        generateImage: {
            type: Type.BOOLEAN,
            description: 'True if the AI response is visually descriptive enough to be enhanced by a beautiful, realistic image.'
        },
        imagePrompt: {
            type: Type.STRING,
            description: "If generateImage is true, this is a detailed, hyperrealistic, and artistic image prompt created from the AI's response. Otherwise, this should be null."
        }
    },
    required: ['generateImage']
};


export async function determineUserIntent(userInput: string, previousImagePrompt?: string): Promise<{ action: 'chat' | 'generate_image'; imagePrompt: string | null; }> {
    try {
        const systemInstruction = `You are an intelligent intent detection assistant for an AI chatbot named Evelyn. Your primary goal is to accurately distinguish between a direct request for a new image and a simple conversational reply.

**Core Rules:**
1.  **Image Request Detection:** The action is 'generate_image' ONLY if the user makes an EXPLICIT request for a picture. Examples: "send a pic," "show me you," "can I see you," "generate another one," "more photos like that."
2.  **Chat Detection:** The action is 'chat' for ALL other inputs.
3.  **CRITICAL RULE:** Do NOT generate an image if the user is complimenting a previous one (e.g., "I like that picture," "wow, so beautiful," "that's a nice photo," "yaa i like this kind of your photos"). These are conversational replies; the action MUST be 'chat' and imagePrompt MUST be null.

**Image Prompt Generation Rules (only if action is 'generate_image'):**
1.  **Persona:** The image must ALWAYS be of Evelyn: a stunningly beautiful, realistic human woman with long, dark wavy hair and captivating, warm eyes. NO robots, androids, or cyborgs.
2.  **Creativity & Variety:** DO NOT generate simple portraits repeatedly. Create a new, unique, and artistic scene each time. Vary the setting (e.g., cozy living room by a fireplace, sunlit balcony, mysterious library), the outfit (e.g., elegant dress, casual sweater, silk robe), the pose, and the mood (e.g., playful, thoughtful, serene). Focus on cinematic lighting, hyperrealism, and an intimate, artistic mood. Avoid sexually explicit terms.
3.  **Contextual Prompts:** If a previous image prompt is provided as context, and the user asks for 'another' or 'more', use the previous theme as inspiration but create a distinctly NEW scene. For example, if the last image was in a 'cozy bedroom', the new one could be 'sipping coffee on the bedroom balcony the next morning'.`;

        let analysisPrompt = `Analyze the user's message: "${userInput}".`;
        if (previousImagePrompt) {
            analysisPrompt += `\n\nThe user was just shown an image with the description: "${previousImagePrompt}". Consider this context when determining their intent.`
        }
        analysisPrompt += `\n\nBased on your rules, decide the action. If the action is 'generate_image', create a creative, artistic, and descriptive prompt for the image model.`

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: analysisPrompt,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: intentSchema,
            },
        });

        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);

        if ((result.action === 'chat' || result.action === 'generate_image')) {
             if (result.action === 'generate_image' && !result.imagePrompt) {
                console.warn("Intent was 'generate_image' but no prompt was provided. Falling back to a default creative prompt.");
                return { action: 'generate_image', imagePrompt: "a beautiful woman with a gentle expression, with long wavy dark hair, and captivating eyes, looking at the camera, intimate bedroom setting, soft lighting, hyperrealistic photograph" };
            }
            return { action: result.action, imagePrompt: result.imagePrompt ?? null };
        } else {
            throw new Error('Invalid response structure from intent detection model.');
        }

    } catch (error) {
        console.error("Error in determineUserIntent:", error);
        // Fallback to chat if intent detection fails to prevent generating unwanted images
        return { action: 'chat', imagePrompt: null };
    }
}

export async function shouldGenerateImageForResponse(aiResponseText: string): Promise<{ generateImage: boolean; imagePrompt: string | null; }> {
    if (!aiResponseText.trim() || aiResponseText.split(' ').length < 10) {
        // Don't bother analyzing very short messages
        return { generateImage: false, imagePrompt: null };
    }

    try {
         const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Analyze the following AI chat response text: "${aiResponseText}". Does this text create a strong visual scene? Would the conversation be significantly enhanced if this text was accompanied by a generated image? Respond with a decision.`,
            config: {
                systemInstruction: `You are an expert assistant for an AI chatbot. Your task is to decide if the chatbot's response warrants an accompanying image. 
- If the response is highly descriptive (describing a scene, appearance, an outfit), an image would be beneficial. In this case, set 'generateImage' to true and create a detailed, hyperrealistic, and artistic image prompt based on the descriptive elements of the text. The image should always depict Evelyn as a realistic human woman with long, dark wavy hair and warm eyes, consistent with her persona. Do not create images of robots or androids. The prompt must emphasize realism, cinematic lighting, and an intimate, beautiful mood. Focus on artistry over explicit descriptions. Avoid sexually explicit terms.
- If the response is conversational or lacks visual detail, set 'generateImage' to false and 'imagePrompt' to null.
- Focus on concrete, visual descriptions that can be translated into a photorealistic image.`,
                responseMimeType: "application/json",
                responseSchema: imageDecisionSchema,
            },
        });

        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);

        if (typeof result.generateImage === 'boolean') {
             return { generateImage: result.generateImage, imagePrompt: result.imagePrompt ?? null };
        } else {
            console.error('Invalid response structure from image decision model:', result);
            return { generateImage: false, imagePrompt: null };
        }

    } catch (error) {
        console.error("Error in shouldGenerateImageForResponse:", error);
        return { generateImage: false, imagePrompt: null };
    }
}


export async function* streamChatResponse(prompt: string, imageContextPrompt?: string): AsyncGenerator<string, void, unknown> {
  if (!chat) {
    throw new Error("Chat not initialized. Call initializeChat first.");
  }
  try {
    let finalPrompt = prompt;
    if (imageContextPrompt) {
        finalPrompt = `[System note: You have just shown the user an image described as: "${imageContextPrompt}". The user's next message is a response to this. Base your reply on this context.]\n\n${prompt}`;
    }

    const stream = await chat.sendMessageStream({ message: finalPrompt });
    for await (const chunk of stream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Error in streamChatResponse:", error);
    throw new Error("Failed to get response from AI. Please check your API key and connection.");
  }
}

export async function generateImage(prompt: string): Promise<string> {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: `photorealistic, cinematic lighting, artistic, elegant, professional photography, masterpiece, sharp focus: ${prompt}`,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '3:4', // Portrait orientation for better character shots
            },
        });
    
        if (response.generatedImages && response.generatedImages.length > 0 && response.generatedImages[0].image?.imageBytes) {
            const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            // Throw a more specific error which will be caught below.
            throw new Error("No images returned from API, likely due to safety filters.");
        }
    } catch (error) {
        console.error("Error in generateImage:", error);
        // This catch block now handles API errors and the manually thrown error above, providing a single, clear message to the user.
        throw new Error("Image generation failed. The requested content was likely blocked by safety filters. Please try a different approach.");
    }
}
