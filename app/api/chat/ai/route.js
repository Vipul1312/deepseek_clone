// export const maxDuration = 60;
// import connectDB from "@/config/db";
// import Chat from "@/models/Chat";
// import { getAuth } from "@clerk/nextjs/server";
// import { NextResponse } from "next/server";
// import OpenAI from "openai";

// // intialize openAI client with Deepseek api key and base url
// const openai = new OpenAI({
//   baseURL: "https://api.deepseek.com",
//   apiKey: process.env.DEEPSEEK_API_KEY,
// });

// export async function POST(req) {
//   try {
//     const { userId } = getAuth(req);

//     // extract chatid and prompt from the request body
//     const { chatId, prompt } = await req.json();

//     if (!userId) {
//       return NextResponse.json({
//         success: false,
//         message: "User not authenticated",
//       });
//     }

//     // find the chat document in the database based on the userid and chatid
//     await connectDB();
//     const data = await Chat.findOne({ userId, _id: chatId });

//     // create a user message object
//     const userPrompt = {
//       role: "user",
//       content: prompt,
//       timestamp: Date.now(),
//     };

//     data.messages.push(userPrompt);
     
//     // call the Deepseek API to get a chat completion
//     const completion = await openai.chat.completions.create({
//       messages: [{ role: "user", content: prompt }],
//       model: "deepseek-chat",
//       store: true,
//     });

//     const message = completion.choices[0].message;
//     message.timestamp = Date.now();
//     data.messages.push(message);
//     data.save();

//     return NextResponse.json({ success: true, data: message });
//   } catch (error) {
//     return NextResponse.json({ success: false, message: error.message });
//   }
// }

export const maxDuration = 60;
import connectDB from "@/config/db";
import Chat from "@/models/Chat";
import { getAuth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { userId } = getAuth(req);

    const { chatId, prompt } = await req.json();

    if (!userId) {
      return NextResponse.json({
        success: false,
        message: "User not authenticated",
      });
    }

    await connectDB();
    const data = await Chat.findOne({ userId, _id: chatId });

    const userPrompt = {
      role: "user",
      content: prompt,
      timestamp: Date.now(),
    };

    data.messages.push(userPrompt);

    // 🔄 deepseek API call
    const completion = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.DEEPSEEK_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
      }
    );

    const result = await completion.json();

    const replyText =
      result?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No response from Deepseek.";

    const message = {
      role: "assistant",
      content: replyText,
      timestamp: Date.now(),
    };

    data.messages.push(message);
    await data.save();

    return NextResponse.json({ success: true, data: message });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message });
  }
}