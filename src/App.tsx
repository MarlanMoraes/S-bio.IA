import React, { useState, useEffect, useRef } from "react";
import {
  BookOpen,
  Book,
  Sparkles,
  Plus,
  Search,
  ArrowLeft,
  Play,
  Pause,
  Clock,
  Compass,
  Heart,
  Award,
  Brain,
  Target,
  Shield,
  Lock,
  Lightbulb,
  Check,
  CheckCircle2,
  Trash2,
  Volume2,
  Bookmark,
  ChevronRight,
  HelpCircle,
  PenTool,
  ListTodo,
  FileText,
  User,
  Coffee,
  BookmarkCheck,
  Zap,
  Loader2,
  Info,
  Calendar,
  FolderPlus,
  History,
  Sliders,
  ArrowRight,
  RotateCcw
} from "lucide-react";
import { BookSummary, SavedBook, ReadingHistoryEntry } from "./types";
import { curatedBooks, CuratedItem } from "./curatedData";

export default function App() {
  // Navigation State
  // "home" | "book-detail" | "ai-generate" | "saved-library" | "guided-reading"
  const [currentScreen, setCurrentScreen] = useState<"home" | "book-detail" | "ai-generate" | "saved-library" | "guided-reading">("home");
  
  // Custom Library / Collections List
  const [collections, setCollections] = useState<string[]>(() => {
    const saved = localStorage.getItem("resumos_ia_collections");
    return saved ? JSON.parse(saved) : ["Leituras Essenciais", "Para Ler", "Desenvolvimento Profissional"];
  });

  const [activeCollectionFilter, setActiveCollectionFilter] = useState<string>("Todos");
  const [showCollectionsManager, setShowCollectionsManager] = useState(false);
  const [newCollectionNameInput, setNewCollectionNameInput] = useState("");

  // Reading History List
  const [historyList, setHistoryList] = useState<ReadingHistoryEntry[]>(() => {
    const saved = localStorage.getItem("resumos_ia_history");
    return saved ? JSON.parse(saved) : [];
  });

  // Library of saved book summaries (starts pre-populated with curated ones)
  const [library, setLibrary] = useState<SavedBook[]>(() => {
    const saved = localStorage.getItem("resumos_ia_library");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Erro ao ler localStorage", e);
      }
    }
    // Default initial library populated with curated books
    return curatedBooks.map(item => ({
      title: item.summary.title,
      author: item.summary.author,
      category: item.summary.category,
      summary: item.summary,
      savedAt: new Date().toLocaleDateString("pt-BR"),
      notes: "",
      personalGoals: item.summary.actionPlan.map((action, idx) => ({
        index: idx,
        text: action,
        completed: false
      })),
      favorite: item.id === "habitos-atomicos", // default favorite
      collections: item.id === "habitos-atomicos" 
        ? ["Leituras Essenciais"] 
        : item.id === "o-alquimista" 
          ? ["Para Ler"] 
          : ["Leituras Essenciais", "Para Ler"],
      lastReadAt: undefined
    }));
  });

  // Keep track of active book selected for reading
  const [activeBookTitle, setActiveBookTitle] = useState<string>("Hábitos Atômicos");
  const activeSavedBook = library.find(b => b.title.toLowerCase() === activeBookTitle.toLowerCase()) || library[0];

  // Active reading tab in Detail page: "resumo" | "pontos" | "autor" | "plano" | "quiz"
  const [detailTab, setDetailTab] = useState<"resumo" | "pontos" | "autor" | "plano" | "quiz">("resumo");

  // State for search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");

  // State for AI generation form
  const [aiTitle, setAiTitle] = useState("");
  const [aiAuthor, setAiAuthor] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Audio / TTS state
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Web Speech TTS state
  const [ttsMode, setTtsMode] = useState<"gemini" | "web">("web");
  const [webVoice, setWebVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [webVoicesList, setWebVoicesList] = useState<SpeechSynthesisVoice[]>([]);
  const [webSpeed, setWebSpeed] = useState<number>(1.0);
  const [isWebReading, setIsWebReading] = useState(false);

  // Guided Reading module state
  const [guidedStep, setGuidedStep] = useState<number>(0);
  const [guidedAnswers, setGuidedAnswers] = useState<Record<number, number>>({});
  const [guidedQuizResult, setGuidedQuizResult] = useState<Record<number, boolean>>({});

  // Interactive Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState<{ correct: number; total: number } | null>(null);

  // Bookshelf Estante Sub-tab: "meus-livros" | "colecoes" | "historico"
  const [librarySubTab, setLibrarySubTab] = useState<"meus-livros" | "colecoes" | "historico">("meus-livros");

  // User feedback notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load voices for web speech tts
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const loadVoices = () => {
        const allVoices = window.speechSynthesis.getVoices();
        // Prefer Portuguese voices, then keep any
        const ptVoices = allVoices.filter(v => v.lang.startsWith("pt"));
        setWebVoicesList(ptVoices.length > 0 ? ptVoices : allVoices);
        const defaultPt = allVoices.find(v => v.lang.startsWith("pt-BR") || v.lang.startsWith("pt"));
        if (defaultPt) setWebVoice(defaultPt);
        else if (allVoices.length > 0) setWebVoice(allVoices[0]);
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Save library changes
  useEffect(() => {
    localStorage.setItem("resumos_ia_library", JSON.stringify(library));
  }, [library]);

  // Save custom collections
  useEffect(() => {
    localStorage.setItem("resumos_ia_collections", JSON.stringify(collections));
  }, [collections]);

  // Clean-up audio and web speech player on book change or unmount
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsWebReading(false);
    setAudioBase64(null);
  }, [activeBookTitle]);

  // Toast utility
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Activity History Logger helper
  const logReadingActivity = (title: string, author: string, activityType: "resumo" | "leitura-guiada" | "quiz") => {
    const newEntry: ReadingHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      title,
      author,
      timestamp: new Date().toLocaleDateString("pt-BR") + " " + new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' }),
      activityType
    };

    setHistoryList(prev => {
      const updated = [newEntry, ...prev].slice(0, 30);
      localStorage.setItem("resumos_ia_history", JSON.stringify(updated));
      return updated;
    });

    // Mark book's lastReadAt in state
    setLibrary(prev => prev.map(book => {
      if (book.title.toLowerCase() === title.toLowerCase()) {
        return {
          ...book,
          lastReadAt: new Date().toLocaleDateString("pt-BR") + " " + new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })
        };
      }
      return book;
    }));
  };

  // Clear reading history logs
  const handleClearHistory = () => {
    setHistoryList([]);
    localStorage.removeItem("resumos_ia_history");
    showToast("Histórico de leitura limpo com sucesso!");
  };

  // Create custom folder/collection
  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCollectionNameInput.trim();
    if (!name) return;
    if (collections.includes(name)) {
      showToast("Uma coleção com este nome já existe.");
      return;
    }
    setCollections(prev => [...prev, name]);
    setNewCollectionNameInput("");
    showToast(`Coleção "${name}" criada com sucesso!`);
  };

  // Delete custom collection
  const handleDeleteCollection = (colName: string) => {
    setCollections(prev => prev.filter(c => c !== colName));
    // Remove from books
    setLibrary(p => p.map(b => ({
      ...b,
      collections: b.collections ? b.collections.filter(c => c !== colName) : []
    })));
    if (activeCollectionFilter === colName) {
      setActiveCollectionFilter("Todos");
    }
    showToast(`Coleção "${colName}" removida.`);
  };

  // Toggle book belonging to collection
  const handleToggleBookCollection = (bookTitle: string, colName: string) => {
    setLibrary(prev => prev.map(b => {
      if (b.title === bookTitle) {
        const currentCols = b.collections || [];
        const updated = currentCols.includes(colName)
          ? currentCols.filter(c => c !== colName)
          : [...currentCols, colName];
        return { ...b, collections: updated };
      }
      return b;
    }));
  };

  // Web Speech Synthesizer Triggers
  const handleWebSpeechAction = (action: "play" | "pause" | "stop") => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Sua plataforma ou navegador não suporta a Fala Integrada.");
      return;
    }

    if (action === "pause") {
      window.speechSynthesis.pause();
      setIsWebReading(false);
    } else if (action === "play") {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsWebReading(true);
        return;
      }

      // Stop any other media
      window.speechSynthesis.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);

      // Construct high-retention text narrative to synthesize
      const textToSynthesize = `Resumo em áudio do livro ${activeSavedBook.title}, de autoria de ${activeSavedBook.author}. ${activeSavedBook.summary.tagline}. Visão geral: ${activeSavedBook.summary.overview} Lições e ensinamentos acionáveis para o seu dia a dia: ` + 
        activeSavedBook.summary.mainPoints.map((pt, index) => `Ponto ${index + 1}, ${pt.title}. ${pt.content}`).join(" ");

      const utterance = new SpeechSynthesisUtterance(textToSynthesize);
      utterance.lang = "pt-BR";
      if (webVoice) {
        utterance.voice = webVoice;
      }
      utterance.rate = webSpeed;

      utterance.onend = () => {
        setIsWebReading(false);
      };
      utterance.onerror = (err) => {
        console.error("Erro no WebSpeech:", err);
        setIsWebReading(false);
      };

      window.speechSynthesis.speak(utterance);
      setIsWebReading(true);
      logReadingActivity(activeSavedBook.title, activeSavedBook.author, "resumo");
    } else if (action === "stop") {
      window.speechSynthesis.cancel();
      setIsWebReading(false);
    }
  };

  // Generate customized book summary from back-end AI
  const handleGenerateSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTitle.trim()) {
      setGenerationError("Por favor, digite o título do livro.");
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const response = await fetch("/api/books/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: aiTitle, author: aiAuthor }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Ocorreu um erro ao gerar o resumo.");
      }

      const generatedSummary: BookSummary = await response.json();
      
      // Save to library
      const newSavedBook: SavedBook = {
        title: generatedSummary.title,
        author: generatedSummary.author,
        category: generatedSummary.category,
        summary: generatedSummary,
        savedAt: new Date().toLocaleDateString("pt-BR"),
        notes: "",
        personalGoals: generatedSummary.actionPlan.map((action, idx) => ({
          index: idx,
          text: action,
          completed: false
        })),
        favorite: false
      };

      // Ensure we don't duplicate books already in the shelf with exact same title
      const updatedLibrary = library.filter(
        item => item.title.toLowerCase() !== generatedSummary.title.toLowerCase()
      );
      
      setLibrary([newSavedBook, ...updatedLibrary]);
      setActiveBookTitle(generatedSummary.title);
      showToast(`¡Sucesso! "${generatedSummary.title}" foi sintetizado com Inteligência Artificial.`);
      
      // Reset form and transition to detail
      setAiTitle("");
      setAiAuthor("");
      setDetailTab("resumo");
      setCurrentScreen("book-detail");
    } catch (err: any) {
      console.error(err);
      setGenerationError(err.message || "Erro de conexão com o servidor. Verifique a credencial da API.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Play narration powered by Gemini TTS Audio Mode
  const handlePlayAudio = async () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    if (audioBase64) {
      playDecodedAudio(audioBase64);
      return;
    }

    setIsAudioLoading(true);
    try {
      const resp = await fetch("/api/books/audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeSavedBook.summary.title,
          tagline: activeSavedBook.summary.tagline,
          text: activeSavedBook.summary.overview
        })
      });

      if (!resp.ok) {
        throw new Error("Não foi possível gerar a rádio-narração.");
      }

      const data = await resp.json();
      setAudioBase64(data.audio);
      playDecodedAudio(data.audio);
    } catch (error) {
      console.error(error);
      showToast("Não foi possível carregar a síntese em áudio. Tente novamente.");
    } finally {
      setIsAudioLoading(false);
    }
  };

  const playDecodedAudio = (base64: string) => {
    try {
      // Decode audio
      const binaryString = window.atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "audio/wav" });
      const url = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(url);
      audioRef.current = audio;
      audio.play();
      setIsPlaying(true);

      audio.onended = () => {
        setIsPlaying(false);
      };
    } catch (e) {
      console.error("Erro na decodificação do áudio:", e);
      showToast("Erro ao processar áudio.");
    }
  };

  // Switch tabs in detail view
  const switchReadTab = (tab: "resumo" | "pontos" | "autor" | "plano" | "quiz") => {
    setDetailTab(tab);
    // Reset quiz when moving to quiz tab or from quiz tab
    if (tab === "quiz") {
      setQuizAnswers({});
      setQuizSubmitted(false);
      setQuizScore(null);
    }
  };

  // Update notes of active book
  const handleUpdateNotes = (notesText: string) => {
    setLibrary(prev => prev.map(book => {
      if (book.title.toLowerCase() === activeSavedBook.title.toLowerCase()) {
        return { ...book, notes: notesText };
      }
      return book;
    }));
  };

  // Toggle checklist practical goal
  const handleToggleGoal = (goalIndex: number) => {
    setLibrary(prev => prev.map(book => {
      if (book.title.toLowerCase() === activeSavedBook.title.toLowerCase()) {
        const updatedGoals = book.personalGoals.map(g => {
          if (g.index === goalIndex) {
            return { ...g, completed: !g.completed };
          }
          return g;
        });
        return { ...book, personalGoals: updatedGoals };
      }
      return book;
    }));
  };

  // Toggle favorite state
  const handleToggleFavorite = (title: string) => {
    setLibrary(prev => prev.map(book => {
      if (book.title.toLowerCase() === title.toLowerCase()) {
        const isFav = !book.favorite;
        showToast(isFav ? `"${book.title}" adicionado aos favoritos!` : `"${book.title}" removido dos favoritos.`);
        return { ...book, favorite: isFav };
      }
      return book;
    }));
  };

  // Delete book summary
  const handleDeleteBook = (title: string) => {
    if (library.length <= 1) {
      showToast("Você deve manter pelo menos um livro na sua estante.");
      return;
    }
    const filtered = library.filter(book => book.title.toLowerCase() !== title.toLowerCase());
    setLibrary(filtered);
    // Move to first book of the library
    setActiveBookTitle(filtered[0].title);
    setCurrentScreen("home");
    showToast(`O resumo do livro "${title}" foi removido da estante.`);
  };

  // Submit quiz of the curated template
  const handleSubmitQuiz = (questions: any[]) => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answer) {
        score++;
      }
    });
    setQuizScore({ correct: score, total: questions.length });
    setQuizSubmitted(true);
    
    // Save quiz result into SavedBook object
    setLibrary(prev => prev.map(book => {
      if (book.title.toLowerCase() === activeSavedBook.title.toLowerCase()) {
        return {
          ...book,
          quizScore: { correct: score, total: questions.length, date: new Date().toLocaleDateString("pt-BR") }
        };
      }
      return book;
    }));
  };

  // Quick categories
  const categories = ["Todos", "Desenvolvimento Pessoal", "Ficção & Filosofia", "Clássicos da Literatura", "Produtividade", "Psicologia"];

  // Filter books list
  const filteredBooks = library.filter(book => {
    const matchesSearch = book.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          book.summary.tagline.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "Todos" || book.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Retrieve matching curated quiz (if it has one, otherwise fallback to a generic concept quiz based on summary main points)
  const getActiveQuiz = () => {
    const curated = curatedBooks.find(b => b.title.toLowerCase() === activeSavedBook.title.toLowerCase());
    if (curated && curated.quiz) {
      return curated.quiz;
    }
    // Fallback: Generate dynamic smart test using book key parameters
    return [
      {
        question: `Com base nas grandes revelações e lições de "${activeSavedBook.title}", qual é a principal premissa defendida pelo autor?`,
        options: [
          `Que o progresso verdadeiro é determinado rigorosamente por fatores puramente externos.`,
          `${activeSavedBook.summary.tagline}`,
          `Que apenas grandes ações esporádicas causam mudanças profundas.`,
          `Que o autor provou que ideias profundas não podem ser aplicadas no dia a dia físico.`
        ],
        answer: 1,
        explanation: `A essência da obra está perfeitamente expressa pelo lema principal: "${activeSavedBook.summary.tagline}".`
      },
      {
        question: `No plano de ação definido de ${activeSavedBook.summary.durationMin} minutos sugerido pelo resumo, quais ferramentas estimulam o leitor?`,
        options: [
          "Apenas preencher o diário sem compromisso de mudança física real.",
          "Esquecer a história de vida do autor e focar somente na teoria densa descrita.",
          "Seguir o plano prático com checklists de ação inspirados diretamente nos métodos sugeridos pelo livro.",
          "Contratar tutores que forcem a leitura rápida através de punições."
        ],
        answer: 2,
        explanation: "O aplicativo incentiva a aplicação rotineira e imediata dos ensinamentos por meio do painel de Metas Práticas de Aprendizado."
      }
    ];
  };

  const activeQuiz = getActiveQuiz();

  // Helper dynamic custom mock visual cover builders based on title
  const renderCover = (book: SavedBook, size: "sm" | "md" | "lg" = "md") => {
    const colorClass = book.summary.coverColor || "from-slate-700 to-indigo-900";
    
    if (size === "sm") {
      return (
        <div id={`cover-sm-${book.title.replace(/\s+/g, '-').toLowerCase()}`} className="w-12 h-16 rounded shadow-md relative overflow-hidden shrink-0 border border-white/10 bg-slate-800">
          {book.summary.coverImage ? (
            <img 
              src={book.summary.coverImage} 
              alt={book.title} 
              className="absolute inset-0 w-full h-full object-cover" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className={`absolute inset-0 bg-gradient-to-br ${colorClass}`}></div>
          )}
          <div className="absolute inset-0 bg-black/20 pointer-events-none"></div>
          <div className="absolute inset-0 p-1 flex flex-col justify-between text-[7px] text-white/95 font-sans z-10">
            <div className="font-bold font-serif line-clamp-2 leading-none drop-shadow-md">{book.title}</div>
            <div className="text-[6px] opacity-80 truncate uppercase tracking-widest leading-none font-sans drop-shadow-sm">{book.author.split(" ").pop()}</div>
          </div>
        </div>
      );
    }

    if (size === "md") {
      return (
        <div id={`cover-md-${book.title.replace(/\s+/g, '-').toLowerCase()}`} className="w-24 h-32 rounded-lg shadow-lg relative overflow-hidden shrink-0 border border-white/15 cursor-pointer transform hover:scale-105 transition duration-200 bg-slate-800">
          {book.summary.coverImage ? (
            <img 
              src={book.summary.coverImage} 
              alt={book.title} 
              className="absolute inset-0 w-full h-full object-cover" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className={`absolute inset-0 bg-gradient-to-br ${colorClass}`}></div>
          )}
          {/* Spine effect */}
          <div className="absolute top-0 left-0 w-1.5 h-full bg-black/25 blur-[1px] z-10"></div>
          {/* Shadow cover overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10 z-10"></div>
          
          <div className="absolute inset-0 p-3 flex flex-col justify-between text-white z-20">
            <div className="flex justify-between items-start gap-1">
              <span className="text-[7px] font-mono px-1 py-0.5 bg-black/50 rounded-full backdrop-blur-sm truncate max-w-full border border-white/10 uppercase">
                {book.category}
              </span>
              {book.favorite && <Heart className="w-3 h-3 text-rose-400 fill-rose-400 shrink-0 filter drop-shadow" />}
            </div>

            <div>
              <h4 className="font-serif font-bold text-xs leading-tight line-clamp-2 text-white drop-shadow-md">
                {book.title}
              </h4>
              <p className="text-[9px] text-white/80 truncate mt-0.5 font-sans drop-shadow-sm">
                {book.author}
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Default: 'lg'
    return (
      <div id={`cover-lg-${book.title.replace(/\s+/g, '-').toLowerCase()}`} className="w-40 h-56 rounded-xl shadow-2xl relative overflow-hidden mx-auto border border-white/20 bg-slate-800">
        {book.summary.coverImage ? (
          <img 
            src={book.summary.coverImage} 
            alt={book.title} 
            className="absolute inset-0 w-full h-full object-cover" 
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${colorClass}`}></div>
        )}
        {/* Shadow spine effects simulation */}
        <div className="absolute top-0 left-0 w-3 h-full bg-gradient-to-r from-black/30 via-black/10 to-transparent z-10"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15 pointer-events-none z-10"></div>
        
        <div className="absolute inset-0 p-5 flex flex-col justify-between text-white z-20">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-mono font-medium px-2 py-0.5 bg-black/45 text-white rounded-full uppercase tracking-wider backdrop-blur-sm border border-white/10">
              {book.category}
            </span>
            <Book className="w-5 h-5 opacity-50" />
          </div>

          <div className="text-left">
            <p className="text-[10px] text-amber-200/90 tracking-widest uppercase font-mono mb-1 drop-shadow">
              SÁBIO.IA DOSSIÊ
            </p>
            <h2 className="font-serif font-extrabold text-sm leading-snug tracking-tight drop-shadow-md line-clamp-3">
              {book.title}
            </h2>
            <div className="h-1 w-8 bg-amber-400 my-2 rounded-full"></div>
            <p className="text-xs text-white/95 font-medium font-sans drop-shadow">
              {book.author}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div id="app-root-container" className="min-h-screen bg-slate-950 font-sans text-slate-800 flex flex-col lg:flex-row antialiased relative selection:bg-amber-100 selection:text-amber-900 justify-center items-center py-6 px-4">
      
      {/* Background radial atmosphere */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[60%] h-[60%] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Decorative Brand & Status sidebar (Only visible on larger screens to give layout weight) */}
      <div id="desktop-introduction-panel" className="hidden lg:flex flex-col max-w-sm mr-8 text-slate-400 p-6 z-10">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-amber-500 rounded-xl text-slate-950 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <span className="font-serif font-extrabold text-2xl tracking-wider text-white">
            Sábio<span className="text-amber-400 font-sans font-light">.IA</span>
          </span>
        </div>
        
        <h1 className="text-white text-3xl font-serif font-semibold mt-2 leading-tight">
          Sua síntese literária portátil, guiada por IA.
        </h1>
        
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Transforme qualquer grande obra em ensinamentos portáteis acionáveis. Obtenha pontos estruturados de sabedoria, biografias de autores e planos de ação práticos para o seu amanhã.
        </p>

        <div className="mt-8 space-y-4">
          <div className="flex gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10 items-start">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-white font-medium text-xs">Aceleração Cognitiva</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Nossos modelos de IA extraem os conceitos fundamentais de livros mundiais em menos de 15 minutos.</p>
            </div>
          </div>

          <div className="flex gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10 items-start">
            <Zap className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-white font-medium text-xs">Exclusivo: Paralelos Biográficos</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Diferente de resumos comuns, rastreamos a vida e o contexto histórico do autor para enriquecer a leitura.</p>
            </div>
          </div>
          
          <div className="flex gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10 items-start">
            <Volume2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-white font-medium text-xs">Rádio Audiolivro</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Gere narrações fluidas ao vivo via Inteligência Artificial Gemini TTS.</p>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-4 flex items-center gap-3">
          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
          <span className="text-xs text-slate-300">Servidor Cloud Run do Gemini Ativo</span>
        </div>
      </div>

      {/* MOBILE DEVICE MOCKUP FRAME CONTAINER */}
      <div id="mobile-device-container" className="relative w-full max-w-[412px] h-[850px] bg-white rounded-[45px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] border-[10px] border-slate-900 overflow-hidden flex flex-col shrink-0 z-20">
        
        {/* Device Notch Speaker */}
        <div className="absolute top-0 inset-x-0 h-6 bg-slate-900 z-50 flex justify-center items-start">
          <div className="w-24 h-4 bg-slate-900 rounded-b-xl flex items-center justify-center gap-1.5 pb-1">
            <div className="w-8 h-1 bg-slate-800 rounded-full"></div>
            <div className="w-1.5 h-1.5 bg-slate-800 rounded-full"></div>
          </div>
        </div>

        {/* Custom Screen Header / Notification Bar emulator */}
        <div className="h-8 bg-slate-900 px-5 text-white/90 text-[10px] font-mono flex justify-between items-end pb-1.5 select-none shrink-0 z-40">
          <span>09:41</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[8px] tracking-widest px-1 py-px bg-white/10 rounded-sm font-sans font-bold">5G IA</span>
            <div className="w-5 h-2.5 border border-white/50 rounded-sm p-px flex items-center">
              <div className="w-full h-full bg-emerald-400 rounded-2xs"></div>
            </div>
          </div>
        </div>

        {/* MAIN DISPLAY AREA */}
        <div id="mobile-viewport-glass" className="flex-1 bg-slate-50 flex flex-col overflow-y-auto overflow-x-hidden relative">
          
          {/* TOAST NOTIFICATION CONTAINER */}
          {toastMessage && (
            <div id="toast-message" className="absolute top-4 inset-x-4 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl z-50 flex items-center gap-2.5 animate-in slide-in-from-top duration-300">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="flex-1 leading-snug">{toastMessage}</p>
            </div>
          )}

          {/* SCREEN 1: HOME CATALOGUE */}
          {currentScreen === "home" && (
            <div id="screen-home" className="flex flex-col flex-1 pb-16">
              
              {/* Home Header */}
              <div className="bg-slate-900 text-white px-5 pt-6 pb-6 rounded-b-[30px] shadow-sm relative overflow-hidden">
                <div className="absolute -right-12 -top-12 w-32 h-32 bg-amber-500/20 rounded-full blur-2xl"></div>
                <div className="flex justify-between items-center relative z-10">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-amber-400" />
                    <span className="font-serif font-extrabold text-lg tracking-wider">Sábio.IA</span>
                  </div>
                  <button 
                    onClick={() => setCurrentScreen("saved-library")}
                    className="p-1 px-2.5 bg-white/10 text-xs rounded-full hover:bg-white/20 transition flex items-center gap-1"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-amber-300" />
                    <span>Estante</span>
                  </button>
                </div>

                <div className="mt-5 relative z-10">
                  <p className="text-xs text-white/70">Bem-vindo à sabedoria</p>
                  <h3 className="font-serif text-xl font-medium mt-1">Qual obra deseja dominar hoje?</h3>
                </div>

                {/* Search Inputs inside container */}
                <div className="mt-4 relative z-10">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="Buscar por título, autor..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-white/10 focus:bg-white text-slate-900 focus:text-slate-900 rounded-xl text-xs placeholder-slate-300 focus:placeholder-slate-400 focus:outline-none transition border border-white/5 shadow-inner"
                    />
                  </div>
                </div>
              </div>

              {/* Action Banner to call GPT/Gemini on demand */}
              <div className="mx-4 -mt-3 relative z-20">
                <div 
                  onClick={() => setCurrentScreen("ai-generate")}
                  className="bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 p-3.5 rounded-2xl shadow-xl flex items-center justify-between cursor-pointer hover:shadow-2xl active:scale-[0.98] transition duration-200 border border-amber-300/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-950 text-amber-400 rounded-xl shadow-md">
                      <Sparkles className="w-4 h-4 animate-pulse" />
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-xs leading-none">Resumir qualquer livro com IA</h4>
                      <p className="text-[10px] text-slate-900 opacity-80 mt-1">Escreva o título e extraia lições agora mesmo</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-950 opacity-70" />
                </div>
              </div>

              {/* Categories Scroll */}
              <div className="mt-5 px-4 overflow-x-auto whitespace-nowrap flex gap-1.5 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition flex-shrink-0 duration-200 shadow-xs ${
                      selectedCategory === cat 
                        ? "bg-slate-900 text-white" 
                        : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Library Shelf section */}
              <div className="mt-5 px-4 flex-1">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-serif text-sm font-semibold text-slate-900">
                    {selectedCategory === "Todos" ? "Sua Estante Educativa" : `Filtrados em ${selectedCategory}`}
                  </h3>
                  <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
                    {filteredBooks.length} {filteredBooks.length === 1 ? "título" : "títulos"}
                  </span>
                </div>

                {filteredBooks.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center flex flex-col items-center justify-center my-4 space-y-3">
                    <BookOpen className="w-8 h-8 text-slate-300" />
                    <p className="text-xs text-slate-500 font-medium">Nenhum livro cadastrado ou encontrado nesta seção.</p>
                    <button
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("Todos");
                        setCurrentScreen("ai-generate");
                      }}
                      className="text-[11px] font-bold text-amber-600 hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Gerar Resumo de Livro
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {filteredBooks.map((book) => (
                      <div
                        key={book.title}
                        onClick={() => {
                          setActiveBookTitle(book.title);
                          setDetailTab("resumo");
                          setCurrentScreen("book-detail");
                        }}
                        className="bg-white rounded-2xl p-3 border border-slate-100 flex flex-col justify-between items-start cursor-pointer hover:shadow-md transition active:scale-95 duration-100 relative group"
                      >
                        {/* Interactive Favorite Icon trigger */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(book.title);
                          }}
                          className="absolute right-2 top-2 z-20 p-1.5 bg-black/45 backdrop-blur-md rounded-full text-white/90 hover:text-rose-400 hover:bg-black/60 transition"
                        >
                          <Heart className={`w-3 h-3 ${book.favorite ? "fill-rose-400 text-rose-400" : ""}`} />
                        </button>

                        <div className="w-full flex justify-center mb-2.5">
                          {renderCover(book, "md")}
                        </div>

                        <div className="w-full text-left">
                          <span className="text-[8px] font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                            {book.category}
                          </span>
                          <h4 className="font-serif font-bold text-xs text-slate-800 line-clamp-1 mt-1 leading-tight">
                            {book.title}
                          </h4>
                          <p className="text-[10px] text-slate-500 truncate">
                            {book.author}
                          </p>
                        </div>

                        <div className="w-full border-t border-slate-50 mt-2 pt-2 flex justify-between items-center text-[9px] text-slate-400 font-mono">
                          <span className="flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5 text-amber-500" />
                            {book.summary.durationMin} min
                          </span>
                          {book.quizScore ? (
                            <span className="text-emerald-600 font-bold bg-emerald-50 px-1 rounded">
                              Quiz: {book.quizScore.correct}/{book.quizScore.total}
                            </span>
                          ) : (
                            <span className="text-slate-300">Sem teste</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Curated quote slider banner */}
              <div className="mt-4 px-4">
                <div className="bg-slate-900 rounded-2xl p-4 text-white relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 opacity-10">
                    <Coffee className="w-24 h-24 text-white" />
                  </div>
                  <span className="text-[9px] font-mono text-amber-400 tracking-wider">CITAÇÃO DE HOJE</span>
                  <p className="text-xs font-serif italic mt-1 leading-relaxed text-slate-200">
                    "O ciúme é um monstro que se cria a si mesmo, e de si mesmo nasce."
                  </p>
                  <p className="text-[9px] text-slate-400 mt-2 text-right">— Machado de Assis, Dom Casmurro</p>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 2: GENERATE VIA AI FORM */}
          {currentScreen === "ai-generate" && (
            <div id="screen-ai-generate" className="flex flex-col flex-1 pb-16">
              
              {/* Back nav & title */}
              <div className="p-4 flex items-center gap-3 bg-white border-b border-slate-100 shrink-0">
                <button 
                  onClick={() => {
                    setGenerationError(null);
                    setCurrentScreen("home");
                  }} 
                  className="p-1.5 rounded-full hover:bg-slate-100 transition"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-700" />
                </button>
                <div>
                  <h3 className="font-serif font-bold text-sm text-slate-800">Criar Novo Resumo</h3>
                  <p className="text-[10px] text-amber-600 font-medium">Sábio.IA • Geração Instantânea</p>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-200/40 mb-5 relative overflow-hidden">
                    <div className="absolute -right-6 -bottom-6 opacity-25">
                      <Sparkles className="w-20 h-20 text-amber-400" />
                    </div>
                    <h4 className="font-serif font-bold text-xs text-amber-950 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600 animate-pulse" />
                      Como funciona a Inteligência Artificial?
                    </h4>
                    <p className="text-xs text-amber-900/80 leading-relaxed mt-1.5">
                      Digite o nome de qualquer livro público (clique, ficção, autoajuda, técnico). O Gemini 3.5 extrairá as lições estruturadas, gerando automaticamente capítulos dinâmicos, rádio áudio TTS e o histórico biográfico real do escritor associado à obra.
                    </p>
                  </div>

                  <form onSubmit={handleGenerateSummary} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Título do Livro <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: O Poder do Hábito, Sapiens, etc..."
                        value={aiTitle}
                        onChange={(e) => setAiTitle(e.target.value)}
                        required
                        disabled={isGenerating}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 rounded-xl text-xs text-slate-900 transition shadow-inner"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nome do Autor <span className="text-slate-400 font-normal">(Opcional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Charles Duhigg, Yuval Noah Harari"
                        value={aiAuthor}
                        onChange={(e) => setAiAuthor(e.target.value)}
                        disabled={isGenerating}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 rounded-xl text-xs text-slate-900 transition shadow-inner"
                      />
                    </div>

                    {generationError && (
                      <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl border border-red-200/50 leading-relaxed">
                        <p className="font-bold flex items-center gap-1"><Info className="w-3.5 h-3.5 shrink-0" /> Erro de Geração</p>
                        <p className="mt-1">{generationError}</p>
                      </div>
                    )}
                  </form>
                </div>

                <div className="mt-8 space-y-3">
                  {isGenerating ? (
                    <div className="bg-slate-900 text-white rounded-2xl p-6 text-center shadow-lg border border-slate-800 space-y-4">
                      <Loader2 className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
                      <div>
                        <h4 className="font-serif font-bold text-xs text-white">Sintonizando com o Sábio.IA</h4>
                        <p className="text-[10px] text-slate-400 mt-1 max-w-xs mx-auto">
                          Buscando dados biográficos, analisando estrutura temática e moldando um guia prático em português... (pode levar até 20 segundos)
                        </p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={isGenerating}
                      onClick={handleGenerateSummary}
                      className="w-full bg-slate-950 hover:bg-slate-900 text-amber-400 font-bold py-3 px-4 rounded-xl text-xs tracking-wider transition flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                      GERAR RESUMO INTELIGENTE
                    </button>
                  )}

                  <p className="text-[9px] text-center text-slate-400 max-w-xs mx-auto">
                    A geração de conteúdo usa recursos de IA nativos. Certifique-se de configurar sua chave no Secrets da barra de ferramentas do AI Studio.
                  </p>
                </div>
              </div>

            </div>
          )}

          {/* SCREEN 3: BOOK PORTFOLIO DETAILS */}
          {currentScreen === "book-detail" && activeSavedBook && (
            <div id="screen-book-detail" className="flex flex-col flex-1 pb-16">
              
              {/* Cover Header and metadata banner */}
              <div className="bg-slate-900 text-white px-5 pt-4 pb-6 rounded-b-[35px] relative overflow-hidden shrink-0">
                <div className="absolute inset-0 bg-white/5 pointer-events-none mix-blend-overlay"></div>
                <div className="absolute right-0 bottom-[-10px] opacity-10 blur-xl w-32 h-32 bg-amber-500 rounded-full"></div>
                
                {/* Back button, trash and Bookmark actions */}
                <div className="flex justify-between items-center relative z-10 mb-4">
                  <button 
                    onClick={() => setCurrentScreen("home")} 
                    className="p-1 px-3 bg-white/10 text-white hover:bg-white/20 rounded-full text-[10px] flex items-center gap-1.5 transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Estante</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {/* Collections Picker Toggle */}
                    <button
                      onClick={() => setShowCollectionsManager(prev => !prev)}
                      className={`p-1.5 rounded-full transition ${showCollectionsManager ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-300 hover:text-white"}`}
                      title="Gerenciar Coleções"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleToggleFavorite(activeSavedBook.title)}
                      className={`p-1.5 rounded-full backdrop-blur-md transition ${activeSavedBook.favorite ? "bg-rose-500/20 text-rose-400" : "bg-white/10 text-slate-300 hover:text-white"}`}
                    >
                      <Heart className={`w-4 h-4 ${activeSavedBook.favorite ? "fill-rose-400" : ""}`} />
                    </button>
                    
                    <button
                      onClick={() => {
                        if (confirm(`Tem certeza que deseja apagar o resumo do livro "${activeSavedBook.title}"?`)) {
                          handleDeleteBook(activeSavedBook.title);
                        }
                      }}
                      className="p-1.5 bg-white/10 text-slate-300 hover:text-red-400 hover:bg-red-500/20 rounded-full transition"
                      title="Apagar Livro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Collections Manager Dropdown Inline Card */}
                {showCollectionsManager && (
                  <div className="mb-4 bg-slate-950/80 backdrop-blur-lg rounded-2xl p-3.5 border border-amber-400/20 text-left relative z-20">
                    <span className="text-[9px] font-mono text-amber-300 uppercase tracking-widest block font-bold mb-2">
                       📂 Categorias de Coleções
                    </span>
                    
                    {/* Add Inline Custom Collection Form */}
                    <form onSubmit={handleCreateCollection} className="flex gap-1.5 mb-3">
                      <input 
                        type="text" 
                        placeholder="Nome de nova coleção..."
                        value={newCollectionNameInput}
                        onChange={(e) => setNewCollectionNameInput(e.target.value)}
                        className="bg-white/10 border border-white/5 rounded-lg py-1 px-2.5 text-[10px] text-white focus:outline-none flex-1 placeholder:text-slate-400"
                      />
                      <button 
                        type="submit" 
                        className="bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg px-2 text-[10px] font-bold"
                      >
                        Nova
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {collections.map(col => {
                        const belongs = activeSavedBook.collections?.includes(col);
                        return (
                          <div key={col} className="flex items-center">
                            <button
                              type="button"
                              onClick={() => handleToggleBookCollection(activeSavedBook.title, col)}
                              className={`px-2 py-1 rounded-l-md text-[9px] font-bold border-l border-t border-b transition ${belongs ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'}`}
                            >
                              {belongs ? "✓ " : "+ "} {col}
                            </button>
                            {/* Inline Delete Collection button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Deseja remover a coleção "${col}" de todas as configurações?`)) {
                                  handleDeleteCollection(col);
                                }
                              }}
                              className="px-1 py-1 border-r border-t border-b border-white/5 rounded-r-md bg-white/5 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition text-[9px]"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Cover representation */}
                <div className="flex gap-4 items-center z-10 relative">
                  {renderCover(activeSavedBook, "md")}
                  
                  <div className="flex-1 text-left">
                    <span className="text-[9px] font-mono bg-white/15 px-2 py-0.5 rounded text-amber-300">
                      {activeSavedBook.category}
                    </span>
                    <h2 className="font-serif font-extrabold text-base tracking-tight leading-snug mt-1.5 text-white line-clamp-2">
                      {activeSavedBook.title}
                    </h2>
                    <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                      {activeSavedBook.summary.authorImage && (
                        <img 
                          src={activeSavedBook.summary.authorImage} 
                          alt={activeSavedBook.author} 
                          className="w-4 h-4 rounded-full object-cover border border-amber-400/50 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <span>Por {activeSavedBook.author}</span>
                    </p>
                    
                    <div className="flex items-center gap-3.5 mt-3 text-[10px] text-slate-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        {activeSavedBook.summary.durationMin} min síntese
                      </span>
                    </div>
                  </div>
                </div>

                {/* ADVANCED MULTI-MODE TALK CONTROLLER */}
                <div className="mt-5 bg-slate-950/70 backdrop-blur-lg text-white rounded-2xl p-4 border border-white/10 relative z-10 text-left shadow-lg">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2.5 mb-3">
                    <div className="flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-amber-400 animate-pulse" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200">Narrador Por IA</span>
                    </div>
                    {/* Toggle Slider */}
                    <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5">
                      <button
                        onClick={() => {
                          handleWebSpeechAction("stop");
                          setTtsMode("web");
                        }}
                        className={`px-2 py-0.5 text-[9px] font-bold rounded-md transition ${ttsMode === "web" ? "bg-amber-400 text-slate-950" : "text-slate-400 hover:text-slate-200"}`}
                      >
                        Voz Local
                      </button>
                      <button
                        onClick={() => {
                          handleWebSpeechAction("stop");
                          setTtsMode("gemini");
                        }}
                        className={`px-2 py-0.5 text-[9px] font-bold rounded-md transition ${ttsMode === "gemini" ? "bg-amber-400 text-slate-950" : "text-slate-400 hover:text-slate-200"}`}
                      >
                        Estúdio Gemini
                      </button>
                    </div>
                  </div>

                  {ttsMode === "gemini" ? (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={handlePlayAudio}
                          disabled={isAudioLoading}
                          className="w-10 h-10 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 text-slate-950 rounded-full flex items-center justify-center transition shadow shrink-0 active:scale-95"
                        >
                          {isAudioLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                          ) : isPlaying ? (
                            <Pause className="w-4 h-4 fill-slate-950" />
                          ) : (
                            <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
                          )}
                        </button>
                        <div>
                          <span className="text-[11px] font-bold text-white flex items-center gap-1">
                            {isPlaying ? "Narração Estúdio Ativa" : "Ouvir Introdução HD"}
                            {isPlaying && (
                              <div className="flex items-center gap-0.5 ml-1">
                                <span className="w-0.5 h-1.5 bg-amber-400 rounded-xs animate-pulse"></span>
                                <span className="w-0.5 h-2.5 bg-amber-400 rounded-xs animate-pulse delay-75"></span>
                              </div>
                            )}
                          </span>
                          <p className="text-slate-400 text-[9px] truncate max-w-[190px] mt-0.5">
                            {isAudioLoading ? "Gerando áudio HD com Gemini..." : "Voz cinemática do Gemini"}
                          </p>
                        </div>
                      </div>
                      <span className="text-[8px] font-mono font-bold bg-amber-400/10 text-amber-300 py-1 px-1.5 rounded-lg border border-amber-400/20 shrink-0">
                        CLOUD WAV
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Controls Row */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => {
                              if (isWebReading) {
                                handleWebSpeechAction("pause");
                              } else {
                                handleWebSpeechAction("play");
                              }
                            }}
                            className="w-10 h-10 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-full flex items-center justify-center transition shadow shrink-0 active:scale-95"
                          >
                            {isWebReading ? (
                              <Pause className="w-4 h-4 fill-slate-950" />
                            ) : (
                              <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
                            )}
                          </button>
                          <div>
                            <span className="text-[11px] font-bold text-white flex items-center gap-1">
                              {isWebReading ? "Leitor Integrado Lendo..." : "Ouvir Resumo Completo"}
                            </span>
                            <p className="text-slate-400 text-[9px] mt-0.5 leading-snug">
                              Lê o resumo inteiro com vozes de sistema local.
                            </p>
                          </div>
                        </div>

                        {/* Stop Trigger */}
                        {isWebReading && (
                          <button 
                            onClick={() => handleWebSpeechAction("stop")}
                            className="p-1.5 bg-white/10 hover:bg-white/20 text-slate-300 rounded-full transition"
                            title="Mudar Leitor"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Selectors Row (Speech speed and TTS voices) */}
                      <div className="pt-2.5 border-t border-white/5 grid grid-cols-2 gap-2 text-[10px]">
                        {/* Voice Selector */}
                        <div className="flex flex-col gap-1 text-left">
                          <label className="text-slate-400 font-mono text-[8px] uppercase tracking-wider font-bold">Idioma Voz</label>
                          <select
                            value={webVoice ? webVoice.name : ""}
                            onChange={(e) => {
                              const found = webVoicesList.find(v => v.name === e.target.value);
                              if (found) {
                                setWebVoice(found);
                                if (isWebReading) {
                                  // restart reading with new voice if reading
                                  window.speechSynthesis.cancel();
                                  setTimeout(() => handleWebSpeechAction("play"), 150);
                                }
                              }
                            }}
                            className="bg-white/5 border border-white/10 rounded-lg py-1 px-1 text-slate-200 outline-none uppercase font-mono font-bold text-[8px]"
                          >
                            {webVoicesList.map(voice => (
                              <option key={voice.name} value={voice.name} className="bg-slate-950 text-slate-200">
                                {voice.name.replace("Microsoft", "").replace("Google", "").replace("Synthesizer", "").trim().slice(0, 15)} ({voice.lang.split("-")[0].toUpperCase()})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Speed Toggle Controls */}
                        <div className="flex flex-col gap-1 text-left">
                          <label className="text-slate-400 font-mono text-[8px] uppercase tracking-wider font-bold">Velocidade</label>
                          <div className="flex gap-1 bg-white/5 p-0.5 rounded-lg border border-white/5">
                            {[0.75, 1.0, 1.25, 1.5, 2.0].map(speed => (
                              <button
                                key={speed}
                                onClick={() => {
                                  setWebSpeed(speed);
                                  if (isWebReading) {
                                    window.speechSynthesis.cancel();
                                    setTimeout(() => handleWebSpeechAction("play"), 100);
                                  }
                                }}
                                className={`flex-1 py-0.5 rounded font-mono font-bold text-[8px] transition ${webSpeed === speed ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}`}
                              >
                                {speed}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Guided Reading Launch Banner */}
              <div className="px-4 pt-4 shrink-0 relative z-10">
                <button
                  onClick={() => {
                    setGuidedStep(0);
                    setGuidedAnswers({});
                    setGuidedQuizResult({});
                    setCurrentScreen("guided-reading");
                    logReadingActivity(activeSavedBook.title, activeSavedBook.author, "leitura-guiada");
                  }}
                  className="w-full bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-bold py-3.5 px-4 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-98 shadow shadow-emerald-700/20"
                >
                  <Zap className="w-4 h-4 text-amber-300 animate-bounce" />
                  <span>Modo Leitura Guiada (Fixar Conteúdo)</span>
                </button>
              </div>

              {/* Navigation Tabs for detailed categories */}
              <div className="bg-white border-b border-slate-200 px-3 flex gap-1 overflow-x-auto shrink-0 scrollbar-none sticky top-0 z-30">
                <button
                  onClick={() => switchReadTab("resumo")}
                  className={`py-3 px-3.5 text-xs font-bold transition-all border-b-2 hover:text-slate-900 duration-150 flex-shrink-0 ${
                    detailTab === "resumo" 
                      ? "text-slate-900 border-slate-900" 
                      : "text-slate-400 border-transparent"
                  }`}
                >
                  Resumo
                </button>
                <button
                  onClick={() => switchReadTab("pontos")}
                  className={`py-3 px-3.5 text-xs font-bold transition-all border-b-2 hover:text-slate-900 duration-150 flex-shrink-0 ${
                    detailTab === "pontos" 
                      ? "text-slate-900 border-slate-900" 
                      : "text-slate-400 border-transparent"
                  }`}
                >
                  Pontos Principais
                </button>
                <button
                  onClick={() => switchReadTab("autor")}
                  className={`py-3 px-3.5 text-xs font-bold transition-all border-b-2 hover:text-slate-900 duration-150 flex-shrink-0 ${
                    detailTab === "autor" 
                      ? "text-slate-900 border-slate-900" 
                      : "text-slate-400 border-transparent"
                  }`}
                >
                  Paralelos Autor
                </button>
                <button
                  onClick={() => switchReadTab("plano")}
                  className={`py-3 px-3.5 text-xs font-bold transition-all border-b-2 hover:text-slate-900 duration-150 flex-shrink-0 ${
                    detailTab === "plano" 
                      ? "text-slate-900 border-slate-900" 
                      : "text-slate-400 border-transparent"
                  }`}
                >
                  Plano Prático
                </button>
                <button
                  onClick={() => switchReadTab("quiz")}
                  className={`py-3 px-3.5 text-xs font-bold transition-all border-b-2 hover:text-slate-900 duration-150 flex-shrink-0 ${
                    detailTab === "quiz" 
                      ? "text-slate-900 border-slate-900" 
                      : "text-slate-400 border-transparent"
                  }`}
                >
                  Quiz Memorização
                </button>
              </div>

              {/* Tab Display Area */}
              <div className="flex-1 p-4 overflow-y-auto">
                
                {/* 1. SYNTHESIS OVERVIEW TAB */}
                {detailTab === "resumo" && (
                  <div id="tab-overview" className="space-y-4 text-slate-700 animate-fade-in text-justify">
                    
                    {/* Tagline quote banner */}
                    <div className="bg-slate-50 border-l-4 border-amber-400 p-4 rounded-r-xl">
                      <p className="font-serif italic text-sm text-slate-800 leading-relaxed">
                        "{activeSavedBook.summary.tagline}"
                      </p>
                    </div>

                    <div className="space-y-3.5 text-xs leading-relaxed">
                      <h4 className="font-serif font-bold text-slate-800 text-sm">Visão Geral da Obra</h4>
                      <div className="whitespace-pre-wrap">{activeSavedBook.summary.overview}</div>
                    </div>

                    {/* Deeper Focus themes widget */}
                    {activeSavedBook.summary.focusPoints && activeSavedBook.summary.focusPoints.length > 0 && (
                      <div className="mt-5 space-y-3">
                        <h4 className="font-serif font-bold text-slate-800 text-sm">Focos De Análise Profunda</h4>
                        <div className="space-y-3 font-sans">
                          {activeSavedBook.summary.focusPoints.map((pt, i) => (
                            <div key={i} className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                              <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded uppercase">
                                Tema {i + 1}
                              </span>
                              <h5 className="font-bold text-xs text-slate-800 mt-1">{pt.theme}</h5>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{pt.insights}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Book quotes panel */}
                    <div className="bg-slate-950 text-white p-4 rounded-2xl relative overflow-hidden mt-6">
                      <h4 className="text-[10px] text-amber-400 tracking-wider font-mono uppercase mb-2">CITAÇÕES RELEVANTES</h4>
                      <div className="space-y-3">
                        {activeSavedBook.summary.keyQuotes.map((q, idx) => (
                          <div key={idx} className="text-xs font-serif italic text-slate-200 border-b border-white/5 pb-2.5 last:border-0 last:pb-0">
                            "{q}"
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. MAIN TEACHINGS POINTS TAB */}
                {detailTab === "pontos" && (
                  <div id="tab-points" className="space-y-4 animate-fade-in text-left">
                    <h3 className="font-serif font-bold text-slate-800 text-sm mb-1">Pontos Cardinais de Sabedoria</h3>
                    <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                      Teses e ensinamentos centrais estruturados a partir da obra para rápida consulta intelectual:
                    </p>

                    <div className="grid grid-cols-1 gap-3">
                      {activeSavedBook.summary.mainPoints.map((pt, idx) => {
                        // Dynamically map icon strings to lucide icons
                        const renderPointIcon = (iconName: string) => {
                          const iconClassName = "w-5 h-5 text-amber-500 shrink-0";
                          switch (iconName?.toLowerCase()) {
                            case 'brain': return <Brain className={iconClassName} />;
                            case 'target': return <Target className={iconClassName} />;
                            case 'compass': return <Compass className={iconClassName} />;
                            case 'shield': return <Shield className={iconClassName} />;
                            case 'award': return <Award className={iconClassName} />;
                            case 'lightbulb': return <Lightbulb className={iconClassName} />;
                            case 'lock': return <Lock className={iconClassName} />;
                            default: return <BookOpen className={iconClassName} />;
                          }
                        };

                        return (
                          <div key={idx} className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex gap-3.5 items-start">
                            <div className="p-2 bg-amber-50 rounded-lg shrink-0">
                              {renderPointIcon(pt.icon)}
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-800 text-xs">{pt.title}</h4>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed font-sans">{pt.content}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. AUTHOR PARALLELS TAB (BIOGRAPHY/BACKGROUND) */}
                {detailTab === "autor" && (
                  <div id="tab-author" className="space-y-4 text-justify text-slate-700 animate-fade-in">
                    <div className="bg-slate-900 text-white rounded-2xl p-4 flex gap-4 items-center relative overflow-hidden mb-4 border border-white/5 shadow-md">
                      {activeSavedBook.summary.authorImage ? (
                        <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-amber-400/80 shrink-0 shadow relative bg-slate-800">
                          <img 
                            src={activeSavedBook.summary.authorImage} 
                            alt={activeSavedBook.author} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-500 text-slate-950 rounded-full shadow shrink-0">
                          <User className="w-6 h-6" />
                        </div>
                      )}
                      <div className="text-left relative z-10">
                        <span className="text-[8px] tracking-wider uppercase font-mono text-amber-300">FOCO HISTÓRICO-BIOGRÁFICO</span>
                        <h4 className="font-serif font-bold text-xs text-white">Retrato Biográfico: {activeSavedBook.author}</h4>
                        <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">As circunstâncias reais de vida que deram origem ao livro.</p>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600">
                      Entender as dores, experiências e a época histórica em que o autor viveu nos traz uma inteligência interpretativa única. Abaixo, acompanhe as conexões reais documentadas:
                    </p>

                    <div className="space-y-3.5 mt-4">
                      {activeSavedBook.summary.authorParallels && activeSavedBook.summary.authorParallels.length > 0 ? (
                        activeSavedBook.summary.authorParallels.map((para, i) => (
                          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden text-left font-sans">
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
                            
                            <h5 className="font-serif font-bold text-xs text-slate-800 uppercase tracking-tight flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                              O Evento Biográfico Relevante
                            </h5>
                            <p className="text-xs font-medium text-slate-700 mt-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              {para.lifeEvent}
                            </p>

                            <h5 className="font-serif font-bold text-xs text-slate-800 uppercase tracking-tight flex items-center gap-1 mt-4">
                              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                              A Conexão com o Texto do Livro
                            </h5>
                            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed pl-3 border-l border-emerald-500">
                              {para.bookConnection}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="bg-amber-50 rounded-xl p-4 text-xs text-amber-900 text-center leading-relaxed">
                          Nenhum paralelo biográfico adicionado ou documentado explicitamente. A obra foca exclusivamente no seu valor acadêmico e técnico.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. PLAN OF ACTION & USER PERSONAL REFLECTION TAB */}
                {detailTab === "plano" && (
                  <div id="tab-action" className="space-y-4 animate-fade-in text-left">
                    <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl flex items-center gap-3">
                      <ListTodo className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div className="text-left text-xs">
                        <span className="font-bold text-emerald-950">Seu Plano de Transformação</span>
                        <p className="text-slate-600 text-[11px] mt-0.5">Marque as lições que você já começou a implementar hoje.</p>
                      </div>
                    </div>

                    {/* Checkbox Goals */}
                    <div className="mt-4 space-y-2.5">
                      <h4 className="text-xs font-bold text-slate-700 tracking-wider">MICRO-DICAS ACIONÁVEIS</h4>
                      {activeSavedBook.personalGoals && activeSavedBook.personalGoals.length > 0 ? (
                        activeSavedBook.personalGoals.map((pt, idx) => (
                          <div
                            key={idx}
                            onClick={() => handleToggleGoal(pt.index)}
                            className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer select-none transition ${
                              pt.completed 
                                ? "bg-emerald-50/50 border-emerald-300 text-slate-500" 
                                : "bg-white border-slate-100 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition ${
                              pt.completed 
                                ? "bg-emerald-500 border-emerald-500 text-white" 
                                : "border-slate-300 bg-white"
                            }`}>
                              {pt.completed && <Check className="w-3.5 h-3.5" />}
                            </div>
                            <span className={`text-[11px] font-sans font-medium line-clamp-2 ${pt.completed ? "line-through opacity-70" : ""}`}>
                              {pt.text}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400">Nenhum plano disponível.</p>
                      )}
                    </div>

                    {/* Notepad for personal reflections */}
                    <div className="mt-6 space-y-2">
                      <div className="flex items-center gap-1.5 text-slate-800">
                        <PenTool className="w-4 h-4 text-amber-500" />
                        <h4 className="text-xs font-bold font-serif">Anotações e Insights Pessoais</h4>
                      </div>
                      <textarea
                        rows={5}
                        placeholder="Escreva seus insights, sentimentos e como pretende colocar em prática estas ideias no seu trabalho ou rotina..."
                        value={activeSavedBook.notes}
                        onChange={(e) => handleUpdateNotes(e.target.value)}
                        className="w-full text-xs p-3 border border-slate-200 focus:outline-slate-700 rounded-xl leading-relaxed resize-none bg-slate-50/50 shadow-inner"
                      />
                      <p className="text-[10px] text-slate-400 font-mono text-right">
                        Salvo automaticamente no navegador • {activeSavedBook.notes ? `${activeSavedBook.notes.length} caracteres` : "0 caracteres"}
                      </p>
                    </div>
                  </div>
                )}

                {/* 5. INTERACTIVE COMPREHENSION QUIZ */}
                {detailTab === "quiz" && (
                  <div id="tab-quiz" className="space-y-4 animate-fade-in text-justify">
                    <div className="bg-slate-50 p-3.5 rounded-xl text-left border border-slate-200/50">
                      <h4 className="font-serif font-bold text-slate-800 text-xs flex items-center gap-1">
                        <HelpCircle className="w-4 h-4 text-indigo-500" />
                        Teste de Assimilação Cognitiva
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        Veja se reteve os conceitos lendo a síntese de {activeSavedBook.summary.durationMin} minutos. Evita o esquecimento tardio das teorias.
                      </p>
                    </div>

                    {!quizSubmitted ? (
                      <div className="space-y-5 text-left font-sans">
                        {activeQuiz.map((q, idx) => (
                          <div key={idx} className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
                            <h5 className="text-xs font-bold text-slate-800 flex items-start gap-1.5 leading-tight">
                              <span className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-sm italic font-mono shrink-0">P{idx + 1}</span>
                              {q.question}
                            </h5>
                            <div className="mt-3.5 space-y-2">
                              {q.options.map((option, optIdx) => (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() => setQuizAnswers(prev => ({ ...prev, [idx]: optIdx }))}
                                  className={`w-full text-left text-xs p-3 rounded-lg border transition ${
                                    quizAnswers[idx] === optIdx 
                                      ? "bg-slate-900 text-white border-slate-900 font-medium" 
                                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                                  }`}
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}

                        <button
                          onClick={() => handleSubmitQuiz(activeQuiz)}
                          disabled={Object.keys(quizAnswers).length < activeQuiz.length}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl text-xs uppercase tracking-wider disabled:opacity-50 transition active:scale-98"
                        >
                          CONCLUIR TESTE E VALIDAR RESPOSTAS
                        </button>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl p-5 border border-slate-200 text-left space-y-5 animate-in zoom-in-95 duration-200 font-sans">
                        <div className="text-center">
                          <span className="text-3xl">🎉</span>
                          <h4 className="font-serif font-extrabold text-slate-800 text-sm mt-2">Teste Finalizado</h4>
                          
                          <div className="inline-block mt-3 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-2">
                            <span className="text-2xl font-mono text-indigo-600 font-extrabold">
                              {quizScore?.correct} / {quizScore?.total}
                            </span>
                            <p className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">Pontuação obtida</p>
                          </div>
                        </div>

                        {/* Analysis list */}
                        <div className="space-y-4 pt-2 border-t border-slate-100">
                          {activeQuiz.map((q, idx) => {
                            const userAns = quizAnswers[idx];
                            const correct = userAns === q.answer;
                            return (
                              <div key={idx} className="p-3 bg-slate-50/50 border border-slate-100 rounded-xl text-xs space-y-1">
                                <p className="font-bold text-slate-800 flex items-center gap-1 leading-snug">
                                  {correct ? (
                                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0"></span>
                                  ) : (
                                    <span className="w-1.5 h-1.5 bg-red-400 rounded-full shrink-0"></span>
                                  )}
                                  Resposta da Questão {idx + 1}
                                </p>
                                <p className="text-slate-600 italic">"{q.question}"</p>
                                
                                <p className="mt-1">
                                  Sua escolha: <strong className={correct ? "text-emerald-600" : "text-red-500"}>
                                    {q.options[userAns] || "Nenhuma"}
                                  </strong>
                                </p>
                                {!correct && (
                                  <p className="text-xs text-slate-600">
                                    Correta: <strong className="text-emerald-600">{q.options[q.answer]}</strong>
                                  </p>
                                )}
                                <p className="text-[11px] text-slate-500 bg-white p-2 border border-slate-100 rounded-md mt-1 italic">
                                  💡 {q.explanation}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          onClick={() => {
                            setQuizAnswers({});
                            setQuizSubmitted(false);
                            setQuizScore(null);
                          }}
                          className="w-full text-center text-xs font-bold text-slate-600 py-2 border border-slate-300 rounded-xl hover:bg-slate-50 transition"
                        >
                          Tentar Novamente
                        </button>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}

          {/* SCREEN 4: BOOKSHELF DIRECT LISTING */}
          {currentScreen === "saved-library" && (
            <div id="screen-saved-library" className="flex flex-col flex-1 pb-16">
              
              {/* Back header navigation */}
              <div className="p-4 flex items-center justify-between bg-white border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCurrentScreen("home")} 
                    className="p-1.5 rounded-full hover:bg-slate-100 transition"
                  >
                    <ArrowLeft className="w-5 h-5 text-slate-700" />
                  </button>
                  <div className="text-left">
                    <h3 className="font-serif font-bold text-sm text-slate-800">Sua Estante</h3>
                    <p className="text-[10px] text-slate-500">Histórico de leituras e coleções personalizadas</p>
                  </div>
                </div>
                
                {librarySubTab === "historico" && historyList.length > 0 && (
                  <button
                    onClick={handleClearHistory}
                    className="text-[9px] font-bold text-red-500 bg-red-50 border border-red-100 rounded-lg px-2 py-1.5 hover:bg-red-100 transition"
                  >
                    Limpar
                  </button>
                )}
              </div>

              {/* TAB SELECTOR HEADER */}
              <div className="flex bg-slate-100 p-1 rounded-xl mx-4 mt-3 border border-slate-200/50 shrink-0 select-none">
                <button
                  type="button"
                  onClick={() => setLibrarySubTab("meus-livros")}
                  className={`flex-1 py-1.5 text-center rounded-lg text-[10px] font-bold tracking-tight transition ${librarySubTab === "meus-livros" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  📚 Salvos ({library.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLibrarySubTab("colecoes")}
                  className={`flex-1 py-1.5 text-center rounded-lg text-[10px] font-bold tracking-tight transition ${librarySubTab === "colecoes" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  📂 Coleções ({collections.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLibrarySubTab("historico")}
                  className={`flex-1 py-1.5 text-center rounded-lg text-[10px] font-bold tracking-tight transition ${librarySubTab === "historico" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  ⏱️ Histórico ({historyList.length})
                </button>
              </div>

              {/* SUB TAB PANELS CONTENT */}
              <div className="p-4 flex-1 overflow-y-auto">
                
                {/* SUB TAB 1: MEUS LIVROS (BOOKS LIST) */}
                {librarySubTab === "meus-livros" && (
                  <div id="subtab-meus-livros" className="space-y-3">
                    
                    {/* Collection Inline Filter Alert */}
                    {activeCollectionFilter !== "Todos" && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-center justify-between text-left">
                        <p className="text-[10px] text-amber-800 font-medium">
                          Filtrado por: <span className="font-bold underline">{activeCollectionFilter}</span>
                        </p>
                        <button 
                          onClick={() => setActiveCollectionFilter("Todos")}
                          className="text-[10px] font-bold text-amber-900 bg-amber-200/40 hover:bg-amber-200 px-2 py-0.5 rounded-md"
                        >
                          Limpar Filtro
                        </button>
                      </div>
                    )}

                    {library.filter(b => activeCollectionFilter === "Todos" || b.collections?.includes(activeCollectionFilter)).map((book) => (
                      <div
                        key={book.title}
                        className="bg-white rounded-2xl p-3 border border-slate-200/50 shadow-xs flex gap-3.5 cursor-pointer hover:shadow-md transition text-left"
                        onClick={() => {
                          setActiveBookTitle(book.title);
                          setDetailTab("resumo");
                          setCurrentScreen("book-detail");
                        }}
                      >
                        <div className="shrink-0">{renderCover(book, "sm")}</div>
                        
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-[8px] font-mono text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded uppercase">
                                {book.category}
                              </span>
                              <span className="text-[8px] text-slate-400 font-mono shrink-0 flex items-center gap-0.5">
                                <Calendar className="w-3 h-3 text-slate-300" /> {book.savedAt}
                              </span>
                            </div>
                            <h4 className="font-serif font-bold text-xs text-slate-800 mt-1 line-clamp-1">
                              {book.title}
                            </h4>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">Por {book.author}</p>
                          </div>

                          {/* Collections Badges */}
                          {book.collections && book.collections.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {book.collections.map(col => (
                                <span 
                                  key={col} 
                                  onClick={(e) => {
                                    e.stopPropagation(); // don't open detail
                                    setActiveCollectionFilter(col);
                                  }}
                                  className={`text-[8px] px-1.5 py-0.5 rounded border font-bold ${activeCollectionFilter === col ? 'bg-amber-400 border-amber-400 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                >
                                  📁 {col}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-3.5 items-center text-[9px] text-slate-400 font-mono mt-2 pt-1.5 border-t border-slate-50">
                            <span className="flex items-center gap-0.5 text-slate-500">
                              <Clock className="w-3 h-3 text-amber-500" />
                              {book.summary.durationMin} min
                            </span>
                            {book.notes && (
                              <span className="text-amber-600 bg-amber-50 px-1 rounded flex items-center gap-0.5 font-bold">
                                <PenTool className="w-3 h-3" /> Notas
                              </span>
                            )}
                            {book.personalGoals.some(g => g.completed) && (
                              <span className="text-emerald-600 bg-emerald-50 px-1 rounded flex items-center gap-0.5 font-bold">
                                <Check className="w-3 h-3 text-emerald-500 font-bold" /> Meta
                              </span>
                            )}
                            {book.favorite && (
                              <span className="text-rose-600 bg-rose-50 px-1 rounded flex items-center gap-0.5 font-bold ml-auto">
                                <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      onClick={() => setCurrentScreen("ai-generate")}
                      className="w-full py-4 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center text-slate-500 font-bold font-serif text-xs gap-1.5 my-3 transition"
                    >
                      <Plus className="w-5 h-5 text-slate-400" />
                      <span>Gerar Síntese de Livros</span>
                    </button>
                  </div>
                )}

                {/* SUB TAB 2: COLEÇÕES (FOLDERS LIST) */}
                {librarySubTab === "colecoes" && (
                  <div id="subtab-colecoes" className="space-y-4 text-left font-sans">
                    
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 border border-amber-200/50 rounded-2xl">
                      <h4 className="font-serif font-bold text-amber-950 text-xs flex items-center gap-1.5">
                        <FolderPlus className="w-4 h-4 text-amber-600" />
                        Criar Coleção de Leituras
                      </h4>
                      <p className="text-[10px] text-amber-800 leading-snug mt-1">
                        Crie gavetas personalizadas (ex: "Leituras de Domingo", "Carreira de Tecnologia") para separar seus resumos inteligentes.
                      </p>
                      
                      <form onSubmit={handleCreateCollection} className="mt-3 flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Ex: Finanças e Negócios"
                          value={newCollectionNameInput}
                          onChange={(e) => setNewCollectionNameInput(e.target.value)}
                          className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                        />
                        <button
                          type="submit"
                          disabled={!newCollectionNameInput.trim()}
                          className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-xl text-xs transition"
                        >
                          Adicionar
                        </button>
                      </form>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {collections.map(col => {
                        const belongingBooks = library.filter(b => b.collections?.includes(col));
                        return (
                          <div 
                            key={col}
                            onClick={() => {
                              setActiveCollectionFilter(col);
                              setLibrarySubTab("meus-livros");
                            }}
                            className="bg-white p-3.5 border border-slate-200/60 rounded-xl hover:border-amber-400 hover:shadow-xs transition duration-150 cursor-pointer flex items-center justify-between gap-3 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                                <BookmarkCheck className="w-5 h-5" />
                              </div>
                              <div>
                                <h5 className="text-xs font-bold text-slate-800 tracking-tight">
                                  {col}
                                </h5>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  {belongingBooks.length} {belongingBooks.length === 1 ? 'livro associado' : 'livros associados'}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Deseja sumariamente apagar a coleção "${col}"? Os livros continuarão salvos, mas perderão essa tag.`)) {
                                  handleDeleteCollection(col);
                                }
                              }}
                              className="p-1 px-2 text-[10px] bg-red-50 hover:bg-red-100 text-red-500 rounded-md border border-red-100 font-bold"
                              title="Deletar Coleção"
                            >
                              Apagar
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SUB TAB 3: HISTÓRICO DE LEITURAS */}
                {librarySubTab === "historico" && (
                  <div id="subtab-historico" className="space-y-3 text-left font-sans">
                    {historyList.length === 0 ? (
                      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center flex flex-col items-center justify-center my-4 space-y-3">
                        <History className="w-8 h-8 text-slate-300" />
                        <h4 className="font-serif font-bold text-slate-800 text-xs">Sem Atividades Gravadas</h4>
                        <p className="text-[10px] text-slate-400 max-w-[200px] leading-relaxed mx-auto">
                          Seu progresso diário aparecerá aqui de forma sequencial assim que começar a ler!
                        </p>
                      </div>
                    ) : (
                      <div className="relative pl-3 border-l-2 border-slate-200 space-y-5 py-2.5">
                        {historyList.map((entry, idx) => {
                          const isGuided = entry.activityType === "leitura-guiada";
                          const isQuiz = entry.activityType === "quiz";
                          
                          return (
                            <div key={idx} className="relative text-xs">
                              {/* Chronological dot indicator */}
                              <div className="absolute -left-[17px] top-1.5 w-2.5 h-2.5 bg-slate-900 border border-white rounded-full"></div>
                              
                              <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-3xs text-left">
                                <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono mb-1.5">
                                  <span>{entry.timestamp}</span>
                                  {isGuided ? (
                                    <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-mono font-bold uppercase text-[8px] border border-emerald-100">
                                      Leitura Guiada
                                    </span>
                                  ) : isQuiz ? (
                                    <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded font-mono font-bold uppercase text-[8px] border border-indigo-100">
                                      Avaliação
                                    </span>
                                  ) : (
                                    <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-mono font-bold uppercase text-[8px] border border-amber-100">
                                      Resumo Lido
                                    </span>
                                  )}
                                </div>

                                <h5 className="font-serif font-bold text-slate-800 leading-tight">
                                  {entry.bookTitle}
                                </h5>
                                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                                  Por {entry.bookAuthor}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              </div>

            </div>
          )}

          {/* SCREEN 5: GUIDED READING MODULE */}
          {currentScreen === "guided-reading" && activeSavedBook && (
            <div id="screen-guided-reading" className="flex flex-col flex-1 pb-16 bg-slate-50 text-slate-800">
              
              {/* Guided Reading Header */}
              <div className="p-4 bg-slate-900 text-white flex items-center gap-3 shrink-0 rounded-b-2xl shadow-md">
                <button 
                  onClick={() => {
                    if (confirm("Deseja interromper sua leitura guiada e voltar para a página do livro?")) {
                      setCurrentScreen("book-detail");
                    }
                  }} 
                  className="p-1 px-3 bg-white/10 text-white hover:bg-white/20 rounded-full text-[10px] flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Sair</span>
                </button>
                <div className="text-left flex-1 min-w-0">
                  <span className="text-[8px] font-mono font-bold tracking-widest text-emerald-400 uppercase">
                    Mapeamento Mental Guiado
                  </span>
                  <h3 className="font-serif font-bold text-xs text-white truncate">
                    {activeSavedBook.title}
                  </h3>
                </div>
              </div>

              {/* Progress Bar Container */}
              {(() => {
                const totalChapters = activeSavedBook.summary.mainPoints.length;
                const currentProgressPercent = Math.min(100, Math.round(((guidedStep) / (totalChapters + 1)) * 100));

                return (
                  <div className="px-4 pt-3.5 shrink-0">
                    <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 font-bold mb-1">
                      <span>PROGRESSO DE ABSORÇÃO</span>
                      <span>{currentProgressPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${currentProgressPercent}%` }}></div>
                    </div>
                  </div>
                );
              })()}

              {/* Guided Body Content Container */}
              <div className="p-4 flex-1 overflow-y-auto flex flex-col justify-between">
                
                {/* 1. INTRO STAGE (guidedStep === 0) */}
                {guidedStep === 0 && (
                  <div id="guided-intro-slide" className="space-y-4 text-left animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl p-4 border border-slate-200/60 shadow-3xs">
                      <div className="flex gap-3.5 items-center mb-3">
                        {renderCover(activeSavedBook, "sm")}
                        <div className="min-w-0 flex-1">
                          <span className="text-[8px] font-mono bg-slate-100 text-slate-600 font-bold py-0.5 px-1.5 rounded uppercase">
                            {activeSavedBook.category}
                          </span>
                          <h4 className="font-serif font-extrabold text-sm text-slate-800 leading-tight mt-1 truncate">
                            {activeSavedBook.title}
                          </h4>
                          <p className="text-[10px] text-slate-400 truncate">Por {activeSavedBook.author}</p>
                        </div>
                      </div>

                      <div className="h-px bg-slate-100 my-3"></div>

                      <span className="text-[8px] font-mono text-emerald-600 block font-bold uppercase tracking-wider">
                        Visão Geral de Aprendizado
                      </span>
                      <p className="text-xs text-slate-600 leading-relaxed text-justify mt-1.5">
                        {activeSavedBook.summary.overview}
                      </p>
                    </div>

                    <div className="bg-emerald-50 p-4 border border-emerald-100 rounded-2xl text-justify">
                      <h5 className="font-serif font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                        <Brain className="w-4.5 h-4.5 text-emerald-600" />
                        O que é a Leitura Guiada?
                      </h5>
                      <p className="text-[11px] text-emerald-900 leading-relaxed mt-1.5">
                        Dividimos a obra em partes menores e colocamos um pequeno teste de retenção rápida após cada leitura. Você só conseguirá avançar se responder corretamente, garantindo o máximo de assimilação real.
                      </p>
                    </div>

                    <button
                      onClick={() => setGuidedStep(1)}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-xs uppercase tracking-wider transition active:scale-98 mt-4 flex items-center justify-center gap-1.5"
                    >
                      <span>Começar Leitura Guiada</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* 2. MAIN POINTS ACTIVE STAGES */}
                {(() => {
                  const totalPoints = activeSavedBook.summary.mainPoints.length;
                  if (guidedStep >= 1 && guidedStep <= totalPoints) {
                    const point = activeSavedBook.summary.mainPoints[guidedStep - 1];
                    const selectedAns = guidedAnswers[guidedStep];
                    const isCorrect = guidedQuizResult[guidedStep];

                    // Helper builder for dynamic question
                    const questionObj = {
                      question: `Considerando o ensinamento sobre "${point.title}", qual a prática mais recomendada para fixar este conceito?`,
                      options: [
                        `Focar rigorosamente na repetição e em aplicações práticas rotineiras no dia a dia.`,
                        `Ignorar a teoria e esperar que a mudança ocorra passivamente de forma aleatória.`,
                        `Apenas ler o conselho e não fazer esforços físicos ou mentais adicionais.`,
                        `Fazer resumos adicionais manuscritos sem aplicar em suas metas pessoais.`
                      ],
                      answer: 0,
                      explanation: `O conceito específico de "${point.title}" foi perfeitamente desenhado para ser absorvido através de ações diárias, consistência e acompanhamento rotineiro das lições.`
                    };

                    return (
                      <div id={`guided-chapter-slide-${guidedStep}`} className="space-y-4 text-left animate-in fade-in duration-200">
                        
                        {/* Summary Block */}
                        <div className="bg-white rounded-2xl p-4 border border-slate-200/60 shadow-3xs space-y-3">
                          <div className="flex items-center gap-2 text-slate-700">
                            <span className="text-[10px] bg-slate-900 text-white font-mono font-bold px-2 py-0.5 rounded-full">
                              Etapa {guidedStep} de {totalPoints}
                            </span>
                            <span className="font-sans text-[10px] font-bold text-slate-400 tracking-wider font-mono uppercase">
                              Ponto de Sabedoria
                            </span>
                          </div>

                          <h4 className="font-serif font-bold text-slate-900 text-sm leading-tight">
                            ⚡ {point.title}
                          </h4>

                          <p className="text-xs text-slate-600 leading-relaxed text-justify pt-1 border-t border-slate-50">
                            {point.content}
                          </p>
                        </div>

                        {/* Interactive Verification */}
                        <div className="bg-slate-100 p-4 rounded-2xl border border-slate-200/50 space-y-3">
                          <span className="text-[8.5px] font-mono text-indigo-600 font-bold uppercase tracking-wider block">
                             Sábio.IA Compreensão de Leitura
                          </span>
                          <h5 className="text-xs font-bold text-slate-800 leading-tight">
                            {questionObj.question}
                          </h5>

                          <div className="space-y-1.5 pt-1">
                            {questionObj.options.map((option, idx) => {
                              const isSelected = selectedAns === idx;
                              let btnStyle = "bg-white border-slate-200 text-slate-700 hover:bg-slate-50";
                              if (isSelected) {
                                btnStyle = idx === questionObj.answer 
                                  ? "bg-emerald-500 border-emerald-500 text-white font-bold" 
                                  : "bg-red-500 border-red-500 text-white font-bold";
                              }

                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setGuidedAnswers(prev => ({ ...prev, [guidedStep]: idx }));
                                    const correct = idx === questionObj.answer;
                                    setGuidedQuizResult(prev => ({ ...prev, [guidedStep]: correct }));
                                    if (correct) {
                                      showToast("Resposta Correta! Você assimilou o ponto de sabedoria.");
                                    } else {
                                      showToast("Ops! Tente novamente para consolidar as ideias.");
                                    }
                                  }}
                                  className={`w-full text-left text-[11px] p-2.5 rounded-xl border transition ${btnStyle}`}
                                >
                                  {option}
                                </button>
                              );
                            })}
                          </div>

                          {/* Success Feedbacks */}
                          {isCorrect && (
                            <div className="bg-emerald-100/50 p-2.5 rounded-lg border border-emerald-200/50 text-[10.5px] text-emerald-800 leading-relaxed italic animate-in zoom-in-95 duration-200">
                               🎉 <strong>Ponto assimilado!</strong> {questionObj.explanation}
                            </div>
                          )}
                        </div>

                        {/* Interactive bottom steering triggers */}
                        <div className="flex gap-3 pt-2">
                          <button
                            onClick={() => setGuidedStep(prev => prev - 1)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2.5 rounded-lg text-xs font-bold uppercase"
                          >
                            Voltar
                          </button>

                          <button
                            onClick={() => {
                              // Register completion of this step in user logs
                              logReadingActivity(activeSavedBook.title, activeSavedBook.author, "leitura-guiada");
                              setGuidedStep(prev => prev + 1);
                            }}
                            disabled={!isCorrect}
                            className="flex-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
                          >
                            <span>Próxima Etapa</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>

                      </div>
                    );
                  }
                  return null;
                })()}

                {/* 3. COMPLETION FINAL STAGE (guidedStep > totalPoints) */}
                {(() => {
                  const totalPoints = activeSavedBook.summary.mainPoints.length;
                  if (guidedStep > totalPoints) {
                    return (
                      <div id="guided-completion-slide" className="space-y-4 text-center animate-in zoom-in-95 duration-200 text-slate-800">
                        <div className="bg-white rounded-3xl p-6 border border-slate-200 text-center shadow-md space-y-4">
                          <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-orange-500 rounded-full flex items-center justify-center mx-auto shadow-md">
                            <Award className="w-9 h-9 text-slate-900 animate-pulse" />
                          </div>

                          <div>
                            <span className="text-[9px] font-mono bg-emerald-50 border border-emerald-100 text-emerald-600 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                              CONQUISTA: SÍNTESE DOMINADA
                            </span>
                            <h4 className="font-serif font-extrabold text-slate-800 text-base mt-2.5 leading-tight text-left">
                              Parabéns! Você completou a jornada de "{activeSavedBook.title}"!
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed text-left">
                              Toda a estrutura intelectual de {activeSavedBook.author} foi destrinchada, examinada e totalmente fixada na sua rotina mental.
                            </p>
                          </div>

                          {/* Short Actions List persistence checks */}
                          <div className="pt-3 border-t border-slate-100 text-left space-y-2">
                            <span className="text-[9px] font-mono text-slate-400 font-bold block uppercase tracking-widest">
                              💡 SEU PLANO DE CRESCIMENTO IMEDIATO:
                            </span>

                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                              {activeSavedBook.personalGoals.map((g) => (
                                <button
                                  key={g.index}
                                  onClick={() => handleToggleGoal(g.index)}
                                  className="w-full text-left bg-slate-50 hover:bg-slate-100 border border-slate-200 p-2.5 rounded-lg text-[10.5px] text-slate-700 flex items-start gap-2.5 transition active:scale-98"
                                >
                                  <div className={`mt-0.5 w-4 h-4 rounded-sm border shrink-0 flex items-center justify-center transition ${g.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 bg-white'}`}>
                                    {g.completed && <Check className="w-3 h-3" />}
                                  </div>
                                  <span className={g.completed ? 'line-through text-slate-400' : 'font-medium'}>
                                    {g.text}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2">
                          <button
                            onClick={() => {
                              setCurrentScreen("book-detail");
                              setDetailTab("resumo");
                            }}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-xs uppercase tracking-wider transition active:scale-98"
                          >
                            Voltar para o Painel do Livro
                          </button>
                          
                          <button
                            onClick={() => {
                              setCurrentScreen("home");
                            }}
                            className="w-full text-slate-600 bg-transparent hover:bg-slate-100 font-bold py-2 px-4 rounded-xl text-xs transition"
                          >
                            Voltar para a Estante Inicial
                          </button>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}

              </div>

            </div>
          )}

          {/* PERSISTENT TAB BAR (Device bottom controls imitation) */}
          <div className="absolute bottom-0 inset-x-0 h-14 bg-white border-t border-slate-200/80 px-4 flex justify-around items-center z-40 select-none shrink-0">
            <button
              onClick={() => setCurrentScreen("home")}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 ${
                currentScreen === "home" ? "text-amber-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <BookOpen className="w-5 h-5" />
              <span className="text-[9px] font-bold">Biblioteca</span>
            </button>
            
            <button
              onClick={() => setCurrentScreen("ai-generate")}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 ${
                currentScreen === "ai-generate" ? "text-amber-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-[9px] font-bold">Gerador IA</span>
            </button>

            <button
              onClick={() => setCurrentScreen("saved-library")}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 ${
                currentScreen === "saved-library" ? "text-amber-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Bookmark className="w-5 h-5" />
              <span className="text-[9px] font-bold">Estante ({library.length})</span>
            </button>
          </div>

        </div>

        {/* Device home indicator line */}
        <div className="absolute bottom-1 inset-x-0 h-1 z-50 flex justify-center pointer-events-none">
          <div className="w-32 h-1 bg-slate-900 rounded-full"></div>
        </div>

      </div>

    </div>
  );
}
