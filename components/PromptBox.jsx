import { assets } from '@/assets/assets';
import { useAppContext } from '@/context/AppContext';
import axios from 'axios';
import Image from 'next/image';
import React, { useState } from 'react';
import toast from 'react-hot-toast';

const PromptBox = ({ isLoading, setIsLoading }) => {
  const [prompt, setPrompt] = useState('');
  const { user, chats, setChats, selectedChat, setSelectedChat } = useAppContext();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(e);
    }
  };

  const sendPrompt = async (e) => {
    const promptCopy = prompt;

    try {
      e.preventDefault();
      if (!user) return toast.error('Login to send message');
      if (isLoading) return toast.error('Wait for the previous prompt response');

      setIsLoading(true);
      setPrompt('');

      const userPrompt = {
        role: 'user',
        content: prompt,
        timestamp: Date.now(),
      };

      // Save user prompt in chats array
      setChats((prevChats) =>
        prevChats.map((chat) =>
          chat._id === selectedChat._id
            ? { ...chat, messages: [...chat.messages, userPrompt] }
            : chat
        )
      );

      // Validate selected chat
      if (!selectedChat || !selectedChat.messages) {
        toast.error('No chat selected or chat is malformed');
        setPrompt(promptCopy);
        setIsLoading(false);
        return;
      }

      // Save user prompt in selected chat
      setSelectedChat((prev) => ({
        ...prev,
        messages: [...prev.messages, userPrompt],
      }));

      // Send prompt to backend
      const { data } = await axios.post(
        '/api/chat/ai',
        {
          chatId: selectedChat._id,
          prompt,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      console.log('AI Response:', data); // Optional debug

      if (data.success) {
        let aiText = '';

        // ✅ deepseek response parsing
        if (data.data?.candidates?.[0]?.content?.[0]?.parts?.[0]?.text) {
          aiText = data.data.candidates[0].content[0].parts[0].text;
        } else if (typeof data.data === 'string') {
          aiText = data.data;
        } else if (data.data?.content) {
          aiText = data.data.content;
        } else {
          aiText = 'No response from AI';
        }

        const aiMessage = {
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
        };

        // Animate assistant message
        const messageTokens = aiText.split(' ');

        setSelectedChat((prev) => ({
          ...prev,
          messages: [...prev.messages, aiMessage],
        }));

        for (let i = 0; i < messageTokens.length; i++) {
          setTimeout(() => {
            const updatedContent = messageTokens.slice(0, i + 1).join(' ');
            const animatedMessage = {
              ...aiMessage,
              content: updatedContent,
            };

            setSelectedChat((prev) => {
              const updatedMessages = [
                ...prev.messages.slice(0, -1),
                animatedMessage,
              ];
              return { ...prev, messages: updatedMessages };
            });
          }, i * 100);
        }

        // Update chats
        setChats((prevChats) =>
          prevChats.map((chat) =>
            chat._id === selectedChat._id
              ? {
                  ...chat,
                  messages: [...chat.messages, { ...aiMessage, content: aiText }],
                }
              : chat
          )
        );
      } else {
        toast.error(data.message || 'AI failed to respond');
        setPrompt(promptCopy);
      }
    } catch (error) {
      const errorMsg =
        error?.response?.data?.message || error.message || 'Something went wrong';
      toast.error(errorMsg);
      setPrompt(promptCopy);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={sendPrompt}
      className={`w-full ${
        selectedChat?.messages.length > 0 ? 'max-w-3xl' : 'max-w-2xl'
      } bg-[#404045] p-4 rounded-3xl mt-4 transition-all`}
    >
      <textarea
        onKeyDown={handleKeyDown}
        className="outline-none w-full resize-none overflow-hidden break-words bg-transparent"
        rows={2}
        placeholder="Message DeepSeek"
        required
        onChange={(e) => setPrompt(e.target.value)}
        value={prompt}
      />

      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <p className="flex items-center gap-2 text-xs border border-gray-400/50 px-2 py-1 rounded-full cursor-pointer hover:bg-gray-500/20 transition">
            <Image className="h-5" src={assets.deepthink_icon} alt="" />
            DeepThink (R1)
          </p>
          <p className="flex items-center gap-2 text-xs border border-gray-400/50 px-2 py-1 rounded-full cursor-pointer hover:bg-gray-500/20 transition">
            <Image className="h-5" src={assets.search_icon} alt="" />
            Search
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Image className="w-5 cursor-pointer" src={assets.pin_icon} alt="" />
          <button
            className={`${
              prompt ? 'bg-primary' : 'bg-[#71717a]'
            } rounded-full p-2 cursor-pointer`}
          >
            <Image
              className="w-3.5 aspect-square"
              src={prompt ? assets.arrow_icon : assets.arrow_icon_dull}
              alt=""
            />
          </button>
        </div>
      </div>
    </form>
  );
};

export default PromptBox;