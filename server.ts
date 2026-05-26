import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Helper to initialize GoogleGenAI lazily and safely
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY no arquivo .env ou Secrets do AI Studio está ausente.");
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// Helper function to fetch real book cover from Google Books API
async function fetchRealBookCover(title: string, author?: string): Promise<string | null> {
  try {
    const query = `${title}${author ? ` ${author}` : ""}`;
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=1`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data: any = await response.json();
    if (data.items && data.items.length > 0) {
      const volumeInfo = data.items[0].volumeInfo;
      if (volumeInfo.imageLinks) {
        // We found images! Prefer thumbnail or smallThumbnail
        let coverUrl = volumeInfo.imageLinks.thumbnail || volumeInfo.imageLinks.smallThumbnail;
        if (coverUrl) {
          // Force HTTPS to avoid mixed content blockages
          coverUrl = coverUrl.replace(/^http:/, "https:");
          return coverUrl;
        }
      }
    }
    return null;
  } catch (err) {
    console.error("Erro ao buscar capa real no Google Books:", err);
    return null;
  }
}

// Fallback helper to fetch cover from Open Library API
async function fetchOpenLibraryCover(title: string, author?: string): Promise<string | null> {
  try {
    const query = `${title}${author ? ` ${author}` : ""}`;
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=1`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data: any = await response.json();
    if (data.docs && data.docs.length > 0) {
      const doc = data.docs[0];
      if (doc.cover_i) {
        return `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
      }
    }
    return null;
  } catch (err) {
    console.error("Erro ao buscar capa no Open Library:", err);
    return null;
  }
}

// REST route - Book synthesis generation
app.post("/api/books/summary", async (req, res) => {
  try {
    const { title, author } = req.body;
    if (!title) {
       res.status(400).json({ error: "Título do livro é obrigatório." });
       return;
    }

    const ai = getGeminiClient();

    const prompt = `Analise o livro "${title}" ${author ? `escrito por "${author}"` : ""}.
Gere um resumo completo, instrutivo e inspirador em português. Adote um tom amigável e focado em aprendizado prático.

Estruture os dados exatamente conforme o schema JSON solicitado:
1. "title": Título oficial e corrigido do livro.
2. "author": Autor do livro.
3. "tagline": Uma frase curta de impacto que define a essência do livro.
4. "category": Categoria (ex: Desenvolvimento Pessoal, Negócios, Filosofia, Psicologia, Ciência, Clássicos, etc.).
5. "coverColor": Sugestão de degrade Tailwind para a capa do livro, por exemplo: "from-amber-600 to-orange-900" ou "from-slate-700 to-emerald-950". Escolha cores ricas que lembrem capas reais.
6. "durationMin": Tempo estimado de leitura da síntese (ex: 15).
7. "overview": Uma introdução robusta e resumida do livro e seus propósitos (2 a 3 parágrafos).
8. "mainPoints": Uma lista de 4 a 6 ensinamentos ou capítulos fundamentais. Cada um com "title", "content" (explicação do raciocínio estruturando a ideia principal de forma clara e detalhada de 2 a 3 frases) e "icon" (um nome de ícone do Lucide, ex: 'brain', 'target', 'compass', 'shield', 'trending-up', 'heart', 'lock', 'book-open', 'award', 'lightbulb', 'users').
9. "focusPoints": Uma lista de 2 a 3 temas filosóficos ou técnicos mais profundos do livro contendo "theme" e "insights" (revelações marcantes sobre esse foco).
10. "authorParallels": Uma ou duas conexões realistas e documentadas entre os eventos da vida do autor ("lifeEvent") e o que ele escreveu na obra ("bookConnection"). Se não existirem conexões documentadas fortes com a vida pessoal do autor, explore como o contexto histórico que o autor viveu influenciou a obra.
11. "keyQuotes": 3 citações memoráveis ou impactantes atribuídas ao livro ou ao autor relevantes para a lição.
12. "actionPlan": 4 lições simples, claras e imediatas em forma de checklist de ação prática que o leitor pode aplicar à sua própria vida profissional ou pessoal a partir de amanhã.
13. "coverImage": Escolha um link de imagem do Unsplash realista de alta definição que represente a capa ou tema do livro, ou use um dos seguintes se for genérico: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600&h=800" (Organização/Moderno), "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600&h=800" (Clássicos/Literatura), "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=600&h=800" (Mente/Psicologia), "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=600&h=800" (Negócios/Foco).
14. "authorImage": Escolha um link de foto de retrato do Unsplash realista para o autor do livro, ou use um dos seguintes se for genérico: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=300&h=300" (Escritor Homem), "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300&h=300" (Escritora Mulher), "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300&h=300" (Homem Intelectual), "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300&h=300" (Intelectual sênior).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Você é um especialista literário, biógrafo e psicólogo cognitivo. Seu trabalho é resumir grandes obras com escrita envolvente, extraindo lições acionáveis, paralelos históricos e biográficos reais sobre o autor e a criação da obra de forma fiel.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "author", "tagline", "category", "coverColor", "coverImage", "authorImage", "durationMin", "overview", "mainPoints", "focusPoints", "authorParallels", "keyQuotes", "actionPlan"],
          properties: {
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            tagline: { type: Type.STRING },
            category: { type: Type.STRING },
            coverColor: { type: Type.STRING },
            coverImage: { type: Type.STRING },
            authorImage: { type: Type.STRING },
            durationMin: { type: Type.INTEGER },
            overview: { type: Type.STRING },
            mainPoints: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["title", "content", "icon"],
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  icon: { type: Type.STRING },
                }
              }
            },
            focusPoints: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["theme", "insights"],
                properties: {
                  theme: { type: Type.STRING },
                  insights: { type: Type.STRING },
                }
              }
            },
            authorParallels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["lifeEvent", "bookConnection"],
                properties: {
                  lifeEvent: { type: Type.STRING },
                  bookConnection: { type: Type.STRING },
                }
              }
            },
            keyQuotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            actionPlan: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new Error("Resposta da IA foi nula ou vazia.");
    }

    const data = JSON.parse(textOutput.trim());

    // Fetch and assign a real book cover picture dynamically from real world APIs
    const queryTitle = data.title || title;
    const queryAuthor = data.author || author;
    const realCover = await fetchRealBookCover(queryTitle, queryAuthor) 
      || await fetchOpenLibraryCover(queryTitle, queryAuthor);
    
    if (realCover) {
      data.coverImage = realCover;
    }

    res.json(data);
  } catch (error: any) {
    console.error("Erro na rota /api/books/summary:", error);
    res.status(500).json({ error: error.message || "Erro interno ao processar inteligência artificial." });
  }
});

// Audio/TTS narration route
app.post("/api/books/audio", async (req, res) => {
  try {
    const { title, tagline, text } = req.body;
    if (!title || !tagline) {
       res.status(400).json({ error: "Título e frase de efeito são obrigatórios para o áudio." });
       return;
    }

    const ai = getGeminiClient();

    // Prepare a compelling summary narrative script for voiceover
    const voiceText = `Olá! Seja bem-vindo à síntese literária por inteligência artificial. Hoje vamos explorar os ensinamentos principais do livro "${title}". Uma obra que pode ser resumida na seguinte essência: "${tagline}". Nos próximos instantes, prepare-se para absorver ideias práticas para transformar sua rotina, entender a mente humana e ver paralelos marcantes com a jornada pessoal do autor. Aproveite a leitura visual a seguir.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Diga com entonação acolhedora, tranquila e inspiradora em português do Brasil: ${voiceText}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    let base64Audio = "";
    if (parts) {
      for (const part of parts) {
        if (part.inlineData?.data) {
          base64Audio = part.inlineData.data;
          break;
        }
      }
    }

    if (!base64Audio) {
      throw new Error("Nenhum arquivo de áudio foi retornado pela IA.");
    }

    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Erro na rota /api/books/audio:", error);
    res.status(500).json({ error: error.message || "Erro ao gerar áudio com Gemini TTS." });
  }
});

// Configure Vite or Static server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express] Servidor ativo e ouvindo em http://0.0.0.0:${PORT}`);
  });
}

startServer();
