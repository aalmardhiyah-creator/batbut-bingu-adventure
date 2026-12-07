import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import {
  Volume2, VolumeX, Play, BookOpen, HelpCircle, Award,
  Heart, Clock, RotateCcw, Home, CheckCircle2, XCircle,
  Sparkles, Star, ArrowRight, ChevronLeft, Lock, Unlock,
  Trophy, Compass, Lightbulb, Eye
} from 'lucide-react';

// ============================================================================
// 1. GOOGLE FONTS & GLOBAL STYLES INJECTION
// ============================================================================
const injectFontsAndStyles = () => {
  if (document.getElementById('batbut-bingu-styles')) return;
  const link = document.createElement('link');
  link.id = 'batbut-bingu-fonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Cairo:wght@500;700;800;900&family=Fredoka:wght@500;600;700&display=swap';
  document.head.appendChild(link);

  const style = document.createElement('style');
  style.id = 'batbut-bingu-styles';
  style.textContent = `
    .font-arabic {
      font-family: 'Amiri', 'Cairo', serif;
      direction: rtl;
      unicode-bidi: isolate;
      line-height: 1.75;
    }
    .font-arabic-ui {
      font-family: 'Cairo', 'Amiri', sans-serif;
      direction: rtl;
      unicode-bidi: isolate;
    }
    .font-ui {
      font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    }
    @keyframes floatSlow {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-6px); }
    }
    .animate-float {
      animation: floatSlow 3.5s ease-in-out infinite;
    }
    @keyframes popIn {
      0% { opacity: 0; transform: scale(0.92) translateY(10px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
    .animate-pop {
      animation: popIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    /* Custom scrollbar for review & lessons */
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: rgba(255, 250, 240, 0.5); border-radius: 99px; }
    ::-webkit-scrollbar-thumb { background: #F59E0B; border-radius: 99px; }
  `;
  document.head.appendChild(style);
};

// ============================================================================
// 2. WEB AUDIO SYNTHESIZER (NO EXTERNAL AUDIO FILES REQUIRED)
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmInterval = null;
    this.bgmPlaying = false;
    this.noteIdx = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopBGM();
    } else if (this.bgmPlaying) {
      this.startBGM();
    }
  }

  playTone(freq, type = 'sine', duration = 0.18, volume = 0.14, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  click() {
    this.playTone(580, 'sine', 0.08, 0.1);
  }

  jump() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.28);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  correct() {
    this.playTone(523.25, 'triangle', 0.18, 0.16, 0);     // C5
    this.playTone(659.25, 'triangle', 0.18, 0.16, 0.09);  // E5
    this.playTone(783.99, 'triangle', 0.28, 0.18, 0.18);  // G5
    this.playTone(1046.5, 'sine', 0.35, 0.15, 0.27);      // C6
  }

  incorrect() {
    this.playTone(330, 'sawtooth', 0.22, 0.08, 0);
    this.playTone(261.63, 'sawtooth', 0.32, 0.08, 0.16);
  }

  splash() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Playful bubbly water splash sound
    [320, 240, 410, 190, 520].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + i * 0.045 + 0.12);
      gain.gain.setValueAtTime(0.11, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.15);
    });
  }

  levelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.25, 0.15, i * 0.11);
    });
  }

  finalVictory() {
    const fanfare = [523.25, 523.25, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.28, 0.16, i * 0.12);
    });
  }

  startBGM() {
    this.bgmPlaying = true;
    if (this.muted) return;
    if (this.bgmInterval) return;

    // Gentle cheerful marimba-style pentatonic melody
    const melody = [
      523.25, 587.33, 659.25, 783.99,
      659.25, 587.33, 523.25, 392.00,
      440.00, 523.25, 587.33, 659.25,
      587.33, 523.25, 440.00, 392.00
    ];

    this.bgmInterval = setInterval(() => {
      if (this.muted || !this.bgmPlaying) return;
      const freq = melody[this.noteIdx % melody.length];
      this.playTone(freq, 'sine', 0.35, 0.035, 0);
      this.noteIdx++;
    }, 520);
  }

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

const soundFX = new SoundEngine();

// ============================================================================
// 3. COMPLETE 30-QUESTION BANK (ACCURATE ARABIC MORPHOLOGY + INDONESIAN)
// ============================================================================
const LEVELS_META = [
  {
    id: 1,
    arabicTitle: 'عَالَمُ الْأَوْزَانِ',
    englishTitle: 'The World of Patterns',
    indonesianDesc: 'Mengenal pola dasar Mizan Sharfi (فَعَلَ) dan huruf-huruf akar kata.',
    islandColor: '#86EFAC',
    accent: 'from-emerald-400 to-teal-500',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300'
  },
  {
    id: 2,
    arabicTitle: 'جَزِيرَةُ الْمُشْتَقَّاتِ',
    englishTitle: 'The Island of Derived Words',
    indonesianDesc: 'Mengenal Isim Fa’il (فَاعِلٌ - pelaku) dan Isim Maf’ul (مَفْعُولٌ - objek).',
    islandColor: '#93C5FD',
    accent: 'from-sky-400 to-blue-500',
    badgeBg: 'bg-sky-100 text-sky-800 border-sky-300'
  },
  {
    id: 3,
    arabicTitle: 'تَحَدِّي الصَّرْفِ',
    englishTitle: 'The Morphology Challenge',
    indonesianDesc: 'Menerapkan pola Sharf pada berbagai akar kata dan membedakan maknanya.',
    islandColor: '#FDBA74',
    accent: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-300'
  }
];

const QUESTIONS_DB = [
  // ================= LEVEL 1: عَالَمُ الْأَوْزَانِ (Q1 - Q10) =================
  {
    id: 1, level: 1,
    question: 'مَا وَزْنُ كَلِمَةِ كَتَبَ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'Kata كَتَبَ terdiri dari 3 huruf asli berharakat fathah (ك = ف، ت = ع، ب = ل), sehingga wazannya adalah فَعَلَ.'
  },
  {
    id: 2, level: 1,
    question: 'مَا الْحُرُوفُ الْأَصْلِيَّةُ فِي كَلِمَةِ نَصَرَ؟',
    options: ['ن، ص، ر', 'ك، ت، ب', 'ج، ل، س', 'ض، ر، ب'],
    correctIndex: 0,
    explanation: 'Huruf-huruf asli (akar kata) dari نَصَرَ (telah menolong) adalah ن (Nun), ص (Shad), dan ر (Ra).'
  },
  {
    id: 3, level: 1,
    question: 'عَلَى أَيِّ وَزْنٍ تَأْتِي كَلِمَةُ جَلَسَ؟',
    options: ['فَاعِلٌ', 'فَعَلَ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 1,
    explanation: 'Kata جَلَسَ (telah duduk) mengikuti pola dasar fi’il tsulatsi mujarrad yaitu فَعَلَ (ج = ف، ل = ع، س = ل).'
  },
  {
    id: 4, level: 1,
    question: 'كَمْ عَدَدُ الْحُرُوفِ الْأَصْلِيَّةِ فِي الْفِعْلِ الثُّلَاثِيِّ الْمُجَرَّدِ؟',
    options: ['حَرْفَانِ', 'ثَلَاثَةُ أَحْرُفٍ', 'أَرْبَعَةُ أَحْرُفٍ', 'خَمْسَةُ أَحْرُفٍ'],
    correctIndex: 1,
    explanation: 'Fi’il Tsulatsi Mujarrad (الْفِعْلُ الثُّلَاثِيُّ الْمُجَرَّدُ) selalu memiliki 3 huruf asli (ثَلَاثَةُ أَحْرُفٍ) yang diwakili oleh ف، ع، ل.'
  },
  {
    id: 5, level: 1,
    question: 'مَاذَا تُمَثِّلُ الْفَاءُ فِي الْمِيزَانِ الصَّرْفِيِّ؟',
    options: ['الْحَرْفَ الْأَصْلِيَّ الْأَوَّلَ', 'الْحَرْفَ الْأَصْلِيَّ الثَّانِيَ', 'الْحَرْفَ الْأَصْلِيَّ الثَّالِثَ', 'الْحَرْفَ الزَّائِدَ'],
    correctIndex: 0,
    explanation: 'Huruf Fa (ف) pada Mizan Sharfi mewakili huruf asli pertama (الْحَرْفَ الْأَصْلِيَّ الْأَوَّلَ) dari sebuah kata.'
  },
  {
    id: 6, level: 1,
    question: 'مَا وَزْنُ كَلِمَةِ فَتَحَ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'Kata فَتَحَ (telah membuka) memiliki tiga huruf asli berharakat fathah, sehingga wazannya adalah فَعَلَ.'
  },
  {
    id: 7, level: 1,
    question: 'مَاذَا تُمَثِّلُ الْعَيْنُ فِي الْمِيزَانِ الصَّرْفِيِّ؟',
    options: ['الْحَرْفَ الْأَوَّلَ', 'الْحَرْفَ الثَّانِيَ', 'الْحَرْفَ الثَّالِثَ', 'الْحَرْفَ الزَّائِدَ'],
    correctIndex: 1,
    explanation: 'Huruf ‘Ain (ع) pada Mizan Sharfi mewakili huruf asli kedua (الْحَرْفَ الثَّانِيَ) dari kata dasar.'
  },
  {
    id: 8, level: 1,
    question: 'مَا وَزْنُ كَلِمَةِ دَخَلَ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'Kata دَخَلَ (telah masuk) sejajar dengan فَعَلَ (د = ف، خ = ع، ل = ل).'
  },
  {
    id: 9, level: 1,
    question: 'مَاذَا تُمَثِّلُ اللَّامُ فِي الْمِيزَانِ الصَّرْفِيِّ؟',
    options: ['الْحَرْفَ الْأَوَّلَ', 'الْحَرْفَ الثَّانِيَ', 'الْحَرْفَ الثَّالِثَ', 'الْحَرْفَ الزَّائِدَ'],
    correctIndex: 2,
    explanation: 'Huruf Lam (ل) pada Mizan Sharfi mewakili huruf asli ketiga (الْحَرْفَ الثَّالِثَ) dari sebuah kata.'
  },
  {
    id: 10, level: 1,
    question: 'مَا وَزْنُ كَلِمَةِ خَرَجَ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'Kata خَرَجَ (telah keluar) adalah kata kerja dasar 3 huruf dengan wazan فَعَلَ.'
  },

  // ================= LEVEL 2: جَزِيرَةُ الْمُشْتَقَّاتِ (Q11 - Q20) =================
  {
    id: 11, level: 2,
    question: 'مَا وَزْنُ كَلِمَةِ كَاتِبٌ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 1,
    explanation: 'كَاتِبٌ (penulis / orang yang menulis) memiliki tambahan Alif setelah huruf pertama, sehingga wazannya فَاعِلٌ.'
  },
  {
    id: 12, level: 2,
    question: 'مَا وَزْنُ كَلِمَةِ مَكْتُوبٌ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 2,
    explanation: 'مَكْتُوبٌ (sesuatu yang ditulis) diawali Mim berfathah dan Wawu sukun sebelum huruf terakhir, wazannya مَفْعُولٌ.'
  },
  {
    id: 13, level: 2,
    question: 'عَلَى أَيِّ وَزْنٍ تَأْتِي كَلِمَةُ نَاصِرٌ؟',
    options: ['فَاعِلٌ', 'فَعَلَ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'نَاصِرٌ (penolong / orang yang menolong) adalah Isim Fa’il yang berwazan فَاعِلٌ.'
  },
  {
    id: 14, level: 2,
    question: 'مَا وَزْنُ كَلِمَةِ مَضْرُوبٌ؟',
    options: ['فَعَلَ', 'مَفْعُولٌ', 'فَاعِلٌ', 'فَعِيلٌ'],
    correctIndex: 1,
    explanation: 'مَضْرُوبٌ (yang dipukul) berasal dari akar ض-ر-ب dengan pola Isim Maf’ul yaitu مَفْعُولٌ.'
  },
  {
    id: 15, level: 2,
    question: 'مَا وَزْنُ كَلِمَةِ جَالِسٌ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 1,
    explanation: 'جَالِسٌ (orang yang duduk) dibentuk dari جَلَسَ mengikuti pola Isim Fa’il: فَاعِلٌ.'
  },
  {
    id: 16, level: 2,
    question: 'مَا وَزْنُ كَلِمَةِ مَنْصُورٌ؟',
    options: ['فَعَلَ', 'فَاعِلٌ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 2,
    explanation: 'مَنْصُورٌ (orang yang ditolong) adalah Isim Maf’ul dari نَصَرَ dan berwazan مَفْعُولٌ.'
  },
  {
    id: 17, level: 2,
    question: 'مَا اسْمُ الْفَاعِلِ مِنَ الْفِعْلِ كَتَبَ؟',
    options: ['مَكْتُوبٌ', 'كَاتِبٌ', 'كِتَابٌ', 'كَتَبَ'],
    correctIndex: 1,
    explanation: 'Isim Fa’il (pelaku) dari كَتَبَ dibentuk dengan wazan فَاعِلٌ menjadi كَاتِبٌ (penulis).'
  },
  {
    id: 18, level: 2,
    question: 'مَا اسْمُ الْمَفْعُولِ مِنَ الْفِعْلِ نَصَرَ؟',
    options: ['نَاصِرٌ', 'نَصَرَ', 'مَنْصُورٌ', 'نَصْرٌ'],
    correctIndex: 2,
    explanation: 'Isim Maf’ul (yang dikenai pekerjaan) dari نَصَرَ dibentuk dengan wazan مَفْعُولٌ menjadi مَنْصُورٌ.'
  },
  {
    id: 19, level: 2,
    question: 'مَا وَزْنُ كَلِمَةِ ضَارِبٌ؟',
    options: ['فَاعِلٌ', 'مَفْعُولٌ', 'فَعَلَ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'ضَارِبٌ (orang yang memukul) mengikuti pola فَاعِلٌ.'
  },
  {
    id: 20, level: 2,
    question: 'مَا مَعْنَى كَلِمَةِ مَكْتُوبٌ؟',
    options: ['شَخْصٌ يَكْتُبُ', 'شَيْءٌ مَكْتُوبٌ', 'فِعْلُ الْكِتَابَةِ', 'مَكَانُ الْكِتَابَةِ'],
    correctIndex: 1,
    explanation: 'مَكْتُوبٌ adalah Isim Maf’ul, sehingga bermakna "sesuatu yang ditulis / tertulis" (شَيْءٌ مَكْتُوبٌ).'
  },

  // ================= LEVEL 3: تَحَدِّي الصَّرْفِ (Q21 - Q30) =================
  {
    id: 21, level: 3,
    question: 'مَا اسْمُ الْفَاعِلِ مِنَ الْجِذْرِ ك، ت، ب؟',
    options: ['مَكْتُوبٌ', 'كَاتِبٌ', 'كِتَابٌ', 'كَتَبَ'],
    correctIndex: 1,
    explanation: 'Dari akar ك، ت، ب, bentuk Isim Fa’il (pelaku) berwazan فَاعِلٌ adalah كَاتِبٌ.'
  },
  {
    id: 22, level: 3,
    question: 'مَا اسْمُ الْمَفْعُولِ مِنَ الْجِذْرِ ن، ص، ر؟',
    options: ['نَاصِرٌ', 'نَصَرَ', 'مَنْصُورٌ', 'نَصْرٌ'],
    correctIndex: 2,
    explanation: 'Dari akar ن، ص، ر, bentuk Isim Maf’ul (yang ditolong) berwazan مَفْعُولٌ adalah مَنْصُورٌ.'
  },
  {
    id: 23, level: 3,
    question: 'أَيُّ كَلِمَةٍ هِيَ فِعْلٌ مَاضٍ؟',
    options: ['كَاتِبٌ', 'مَكْتُوبٌ', 'كَتَبَ', 'كِتَابٌ'],
    correctIndex: 2,
    explanation: 'كَتَبَ (telah menulis) adalah Fi’il Madhi (kata kerja lampau) berwazan فَعَلَ.'
  },
  {
    id: 24, level: 3,
    question: 'مَا وَزْنُ اسْمِ الْفَاعِلِ مِنَ الْفِعْلِ الثُّلَاثِيِّ الْمُجَرَّدِ؟',
    options: ['فَاعِلٌ', 'مَفْعُولٌ', 'فَعَلَ', 'فَعِيلٌ'],
    correctIndex: 0,
    explanation: 'Wazan standar untuk Isim Fa’il dari Fi’il Tsulatsi Mujarrad adalah فَاعِلٌ.'
  },
  {
    id: 25, level: 3,
    question: 'مَا وَزْنُ اسْمِ الْمَفْعُولِ مِنَ الْفِعْلِ الثُّلَاثِيِّ الْمُجَرَّدِ؟',
    options: ['فَاعِلٌ', 'مَفْعُولٌ', 'فَعَلَ', 'فَعِيلٌ'],
    correctIndex: 1,
    explanation: 'Wazan standar untuk Isim Maf’ul dari Fi’il Tsulatsi Mujarrad adalah مَفْعُولٌ.'
  },
  {
    id: 26, level: 3,
    question: 'مَا الْفَرْقُ بَيْنَ كَاتِبٌ وَمَكْتُوبٌ؟',
    options: ['لَا فَرْقَ بَيْنَهُمَا', 'يَخْتَلِفَانِ فِي الْوَزْنِ وَالْمَعْنَى', 'كِلَاهُمَا فِعْلٌ مَاضٍ', 'كِلَاهُمَا حَرْفٌ'],
    correctIndex: 1,
    explanation: 'كَاتِبٌ (فَاعِلٌ = penulis) dan مَكْتُوبٌ (مَفْعُولٌ = yang ditulis) berbeda baik dari segi wazan maupun maknanya.'
  },
  {
    id: 27, level: 3,
    question: 'مَا الْكَلِمَةُ الَّتِي تَأْتِي عَلَى وَزْنِ فَاعِلٌ مِنَ الْجِذْرِ ض، ر، ب؟',
    options: ['مَضْرُوبٌ', 'ضَارِبٌ', 'ضَرَبَ', 'ضَرْبٌ'],
    correctIndex: 1,
    explanation: 'Memasukkan akar ض، ر، ب ke wazan فَاعِلٌ menghasilkan kata ضَارِبٌ (orang yang memukul).'
  },
  {
    id: 28, level: 3,
    question: 'مَا الْكَلِمَةُ الَّتِي تَأْتِي عَلَى وَزْنِ مَفْعُولٌ مِنَ الْجِذْرِ ض، ر، ب؟',
    options: ['ضَارِبٌ', 'ضَرَبَ', 'مَضْرُوبٌ', 'ضَرْبٌ'],
    correctIndex: 2,
    explanation: 'Memasukkan akar ض، ر، ب ke wazan مَفْعُولٌ menghasilkan kata مَضْرُوبٌ (yang dipukul).'
  },
  {
    id: 29, level: 3,
    question: 'مَا التَّرْتِيبُ الصَّحِيحُ لِلْفِعْلِ وَاسْمِ الْفَاعِلِ وَاسْمِ الْمَفْعُولِ؟',
    options: ['كَتَبَ، كَاتِبٌ، مَكْتُوبٌ', 'كَاتِبٌ، كَتَبَ، مَكْتُوبٌ', 'مَكْتُوبٌ، كَاتِبٌ، كَتَبَ', 'كَتَبَ، مَكْتُوبٌ، كَاتِبٌ'],
    correctIndex: 0,
    explanation: 'Urutan yang benar adalah: Fi’il (كَتَبَ) → Isim Fa’il (كَاتِبٌ) → Isim Maf’ul (مَكْتُوبٌ).'
  },
  {
    id: 30, level: 3,
    question: 'مَا وَزْنُ كَلِمَةِ مَفْتُوحٌ؟',
    options: ['فَاعِلٌ', 'فَعَلَ', 'مَفْعُولٌ', 'فَعِيلٌ'],
    correctIndex: 2,
    explanation: 'مَفْتُوحٌ (yang dibuka) berasal dari فَتَحَ dan mengikuti pola Isim Maf’ul yaitu مَفْعُولٌ.'
  }
];

// ============================================================================
// 4. 3D THREE.JS ADVENTURE STAGE (BATBUT & BINGU + FLOATING PLATFORMS)
// ============================================================================
const ThreeAdventureCanvas = ({
  screen,
  currentLevel,
  platformIndex, // 0 to 10 during gameplay
  batbutState,   // 'idle' | 'happy' | 'excited' | 'confused' | 'sad' | 'proud' | 'jumping'
  binguState,    // 'idle' | 'explaining' | 'happy' | 'surprised' | 'encouraging' | 'celebrating'
  jumpTrigger,   // increments on every valid jump
  splashTrigger  // increments when an answer is wrong so they splash into the water
}) => {
  const mountRef = useRef(null);
  const stateRef = useRef({
    screen,
    currentLevel,
    platformIndex,
    batbutState,
    binguState,
    jumpTrigger,
    lastJumpTrigger: 0,
    jumpProgress: 1,
    jumpFrom: new THREE.Vector3(0, 0.55, 0),
    jumpTo: new THREE.Vector3(0, 0.55, 0),
    splashTrigger,
    lastSplashTrigger: 0,
    splashProgress: 1
  });

  useEffect(() => {
    stateRef.current.screen = screen;
    stateRef.current.currentLevel = currentLevel;
    stateRef.current.platformIndex = platformIndex;
    stateRef.current.batbutState = batbutState;
    stateRef.current.binguState = binguState;
    stateRef.current.jumpTrigger = jumpTrigger;
    stateRef.current.splashTrigger = splashTrigger;
  }, [screen, currentLevel, platformIndex, batbutState, binguState, jumpTrigger, splashTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene & Crisp Arctic Sky Atmosphere
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#BAE6FD'); // Bright pastel sky blue
    scene.fog = new THREE.FogExp2('#BAE6FD', 0.0115);

    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      200
    );
    camera.position.set(0, 5.2, 10.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // Warm Sunlight & Soft Arctic Sky Lighting
    const hemiLight = new THREE.HemisphereLight('#F0F9FF', '#38BDF8', 0.92);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#FFFBEB', 1.15);
    dirLight.position.set(14, 24, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 75;
    const d = 24;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    // Gentle Sun Glow in the Arctic Sky
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 24, 24),
      new THREE.MeshBasicMaterial({ color: '#FEF9C3' })
    );
    sunMesh.position.set(18, 19, -45);
    scene.add(sunMesh);

    // ========================================================================
    // CRYSTAL-CLEAR LAKE WATER & LAKE BED (SHARED ACROSS ALL LEVELS)
    // ========================================================================
    const lakeBed = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.9 })
    );
    lakeBed.rotation.x = -Math.PI / 2;
    lakeBed.position.y = -1.6;
    scene.add(lakeBed);

    const waterGeo = new THREE.PlaneGeometry(220, 220, 64, 64);
    const waterPosAttr = waterGeo.attributes.position;
    const waterBaseZ = new Float32Array(waterPosAttr.count);
    for (let i = 0; i < waterPosAttr.count; i++) {
      waterBaseZ[i] = waterPosAttr.getZ(i);
    }

    const waterMat = new THREE.MeshStandardMaterial({
      color: '#06B6D4',
      roughness: 0.16,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -0.58;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // ========================================================================
    // THREE DISTINCT LEVEL ENVIRONMENT GROUPS (COMPLETE SWAPPING PER LEVEL)
    // ========================================================================
    const level1Group = new THREE.Group();
    const level2Group = new THREE.Group();
    const level3Group = new THREE.Group();
    scene.add(level1Group);
    scene.add(level2Group);
    scene.add(level3Group);

    // ------------------------------------------------------------------------
    // LEVEL 1 ENVIRONMENT: THE KNOWLEDGE LAKE (TROPICAL GREEN ISLANDS & WATERFALLS)
    // ------------------------------------------------------------------------
    const l1HillsMat = new THREE.MeshStandardMaterial({ color: '#4ADE80', roughness: 0.8 });
    const l1CliffMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.85 });
    const l1TrunkMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.85 });
    const l1LeafMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.65 });
    const l1WaterfallMat = new THREE.MeshStandardMaterial({
      color: '#E0F2FE',
      emissive: '#38BDF8',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.88
    });

    const l1Waterfalls = [];
    const l1IslandsData = [
      { x: -18, z: -48, r: 12, h: 11, hasWaterfall: true },
      { x: 19, z: -52, r: 13, h: 13, hasWaterfall: true },
      { x: -34, z: -38, r: 10, h: 8, hasWaterfall: false },
      { x: 35, z: -40, r: 10, h: 9, hasWaterfall: false },
      { x: -7.5, z: -6, r: 2.3, h: 1.4, hasWaterfall: false },
      { x: 7.8, z: -13, r: 2.5, h: 1.6, hasWaterfall: false },
      { x: -8.2, z: -22, r: 2.6, h: 1.5, hasWaterfall: false },
      { x: 8.0, z: -31, r: 2.4, h: 1.7, hasWaterfall: false }
    ];

    l1IslandsData.forEach((isl, idx) => {
      const g = new THREE.Group();
      g.position.set(isl.x, -0.5, isl.z);

      const cliff = new THREE.Mesh(
        new THREE.CylinderGeometry(isl.r * 0.92, isl.r * 1.15, isl.h, 10),
        l1CliffMat
      );
      cliff.position.y = isl.h * 0.5;
      g.add(cliff);

      const grassCap = new THREE.Mesh(
        new THREE.SphereGeometry(isl.r * 0.98, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        l1HillsMat
      );
      grassCap.scale.set(1, 0.35, 1);
      grassCap.position.y = isl.h;
      g.add(grassCap);

      // Lush Tropical Trees & Flowers
      const treeCount = isl.r > 5 ? 4 : 2;
      for (let tr = 0; tr < treeCount; tr++) {
        const ang = (tr / treeCount) * Math.PI * 2 + idx;
        const dist = isl.r * 0.45;
        const tx = Math.cos(ang) * dist;
        const tz = Math.sin(ang) * dist;
        const ty = isl.h + isl.r * 0.22;

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 8), l1TrunkMat);
        trunk.position.set(tx, ty + 0.6, tz);
        g.add(trunk);

        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 12), l1LeafMat);
        crown.position.set(tx, ty + 1.65, tz);
        g.add(crown);

        // Colorful Tropical Flowers
        const flowerColors = ['#F472B6', '#FACC15', '#FB7185', '#C084FC'];
        const flower = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.28, 0),
          new THREE.MeshStandardMaterial({ color: flowerColors[(tr + idx) % flowerColors.length] })
        );
        flower.position.set(tx + 0.75, ty + 0.15, tz + 0.55);
        g.add(flower);
      }

      // Cascading Waterfall on Distant Cliffs
      if (isl.hasWaterfall) {
        const wf = new THREE.Mesh(new THREE.BoxGeometry(2.8, isl.h * 0.98, 0.6), l1WaterfallMat);
        wf.position.set(0, isl.h * 0.5, isl.r * 0.92);
        g.add(wf);
        l1Waterfalls.push(wf);

        const foam = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 3.2, 0.35, 14),
          new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.85 })
        );
        foam.position.set(0, 0.15, isl.r * 0.98);
        g.add(foam);
      }

      level1Group.add(g);
    });

    // ------------------------------------------------------------------------
    // LEVEL 2 ENVIRONMENT: THE FROZEN ISLAND (SNOWY MOUNTAINS & ICEBERGS)
    // ------------------------------------------------------------------------
    const mountainRockMat = new THREE.MeshStandardMaterial({
      color: '#60A5FA',
      roughness: 0.82
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#E0F2FE',
      emissiveIntensity: 0.18,
      roughness: 0.4
    });
    const reflectionMat = new THREE.MeshBasicMaterial({
      color: '#E0F2FE',
      transparent: true,
      opacity: 0.25
    });

    const l2MountainSpecs = [
      { x: -30, z: -56, r: 17, h: 22 },
      { x: -12, z: -60, r: 20, h: 28 },
      { x: 9, z: -62, r: 22, h: 31 },
      { x: 28, z: -56, r: 18, h: 24 },
      { x: -44, z: -42, r: 14, h: 17 },
      { x: 45, z: -40, r: 15, h: 18 }
    ];

    const mountainReflections = [];
    l2MountainSpecs.forEach((m, idx) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(m.x, -0.6, m.z);

      const peak = new THREE.Mesh(new THREE.ConeGeometry(m.r, m.h, 7), mountainRockMat);
      peak.position.y = m.h * 0.5;
      peak.rotation.y = idx * 0.7;
      mGroup.add(peak);

      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(m.r * 0.56, m.h * 0.56, 7),
        snowCapMat
      );
      snowCap.position.y = m.h * 0.73;
      snowCap.rotation.y = idx * 0.7;
      mGroup.add(snowCap);

      const refl = new THREE.Mesh(
        new THREE.ConeGeometry(m.r * 0.75, m.h * 0.5, 7),
        reflectionMat
      );
      refl.scale.set(1, -1, 0.25);
      refl.position.set(0, -0.02, m.r * 0.55);
      mGroup.add(refl);
      mountainReflections.push(refl);

      level2Group.add(mGroup);
    });

    const icebergs = [];
    const icebergCoords = [
      [-6.2, -3.5, 1.15], [6.4, -7.0, 1.25], [-6.8, -12.5, 1.4], [6.2, -17.0, 1.2],
      [-6.5, -23.0, 1.45], [7.0, -28.0, 1.3], [-6.2, -33.5, 1.4], [6.5, -37.5, 1.25]
    ];

    const icebergBodyMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      roughness: 0.25,
      metalness: 0.08
    });
    const icebergSnowMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.38
    });

    icebergCoords.forEach(([ix, iz, baseScale], idx) => {
      const berg = new THREE.Group();
      berg.position.set(ix, -0.35, iz);
      berg.scale.setScalar(baseScale);

      const floe = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.4, 0.65, 8), icebergBodyMat);
      floe.receiveShadow = true;
      berg.add(floe);

      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(1.3, 2.4 + (idx % 3) * 0.55, 6),
        icebergSnowMat
      );
      spire.position.set(-0.15, 1.15, 0.1);
      spire.rotation.y = idx * 0.9;
      berg.add(spire);

      const subSpire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.4, 5), icebergBodyMat);
      subSpire.position.set(0.7, 0.65, -0.2);
      berg.add(subSpire);

      level2Group.add(berg);
      icebergs.push({ group: berg, baseScale, phase: idx * 0.9, baseY: -0.35 });
    });

    // ------------------------------------------------------------------------
    // LEVEL 3 ENVIRONMENT: THE CHALLENGE SUMMIT (ICE CASTLE, PEAKS & AURORA)
    // ------------------------------------------------------------------------
    // Towering Jagged Summit Peaks
    const l3PeakMat = new THREE.MeshStandardMaterial({ color: '#4338CA', roughness: 0.75 });
    [
      { x: -28, z: -58, r: 16, h: 30 },
      { x: 28, z: -58, r: 16, h: 30 },
      { x: -42, z: -45, r: 14, h: 24 },
      { x: 42, z: -45, r: 14, h: 24 }
    ].forEach((pk, idx) => {
      const pg = new THREE.Group();
      pg.position.set(pk.x, -0.6, pk.z);
      const body = new THREE.Mesh(new THREE.ConeGeometry(pk.r, pk.h, 6), l3PeakMat);
      body.position.y = pk.h * 0.5;
      pg.add(body);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(pk.r * 0.58, pk.h * 0.58, 6), snowCapMat);
      cap.position.y = pk.h * 0.74;
      pg.add(cap);
      level3Group.add(pg);
    });

    // Grand Glowing Ice Castle at the Summit Horizon!
    const castleGroup = new THREE.Group();
    castleGroup.position.set(0, -0.4, -52);
    const castleIceMat = new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      emissive: '#38BDF8',
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.15
    });
    const castleSpireMat = new THREE.MeshStandardMaterial({
      color: '#F0F9FF',
      emissive: '#818CF8',
      emissiveIntensity: 0.45,
      roughness: 0.15
    });

    // Castle Base Citadel
    const citadel = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 8), castleIceMat);
    citadel.position.y = 4;
    castleGroup.add(citadel);

    // Central Grand Tower & Side Towers
    [
      { x: 0, z: 0, r: 2.6, h: 16, spireH: 7 },
      { x: -5.5, z: 1.5, r: 1.7, h: 12, spireH: 5 },
      { x: 5.5, z: 1.5, r: 1.7, h: 12, spireH: 5 },
      { x: -9.0, z: -1.0, r: 1.4, h: 9.5, spireH: 4 },
      { x: 9.0, z: -1.0, r: 1.4, h: 9.5, spireH: 4 }
    ].forEach((tw) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(tw.r * 0.9, tw.r, tw.h, 8), castleIceMat);
      tower.position.set(tw.x, tw.h * 0.5, tw.z);
      castleGroup.add(tower);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(tw.r * 1.15, tw.spireH, 8), castleSpireMat);
      roof.position.set(tw.x, tw.h + tw.spireH * 0.5, tw.z);
      castleGroup.add(roof);
    });
    level3Group.add(castleGroup);

    // Shimmering Aurora Borealis Ribbons in the Sky
    const auroraRibbons = [];
    const auroraColors = ['#34D399', '#38BDF8', '#C084FC'];
    auroraColors.forEach((col, aIdx) => {
      const ribbon = new THREE.Mesh(
        new THREE.PlaneGeometry(75, 5.5, 24, 1),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide
        })
      );
      ribbon.position.set(0, 17 + aIdx * 2.4, -55 - aIdx * 4);
      ribbon.rotation.x = 0.25;
      level3Group.add(ribbon);
      auroraRibbons.push(ribbon);
    });

    // Magical Floating Crystals Flanking the Summit Path
    const l3Crystals = [];
    for (let cIdx = 0; cIdx < 10; cIdx++) {
      const side = cIdx % 2 === 0 ? -1 : 1;
      const crys = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshStandardMaterial({
          color: cIdx % 3 === 0 ? '#E879F9' : '#38BDF8',
          emissive: cIdx % 3 === 0 ? '#A855F7' : '#0284C7',
          emissiveIntensity: 0.45,
          roughness: 0.15
        })
      );
      crys.scale.set(0.85, 1.9, 0.85);
      crys.position.set(side * (6.2 + (cIdx % 3) * 1.4), 1.6, -cIdx * 4.2 - 2);
      level3Group.add(crys);
      l3Crystals.push(crys);
    }

    // ========================================================================
    // ENVIRONMENT: 11 WIDE FLOATING PLATFORMS + LEVEL 3 FROZEN BRIDGES + SPLASH
    // ========================================================================
    const platformsGroup = new THREE.Group();
    scene.add(platformsGroup);

    const platformPositions = [];
    const platformMeshes = [];

    const platBaseMat = new THREE.MeshStandardMaterial({
      color: '#D97706',
      roughness: 0.45,
      metalness: 0.06
    });
    const platTopMat = new THREE.MeshStandardMaterial({
      color: '#4ADE80',
      emissive: '#16A34A',
      emissiveIntensity: 0.12,
      roughness: 0.45
    });
    const platRimMat = new THREE.MeshStandardMaterial({
      color: '#FDE047',
      roughness: 0.35
    });
    const goldIceTopMat = new THREE.MeshStandardMaterial({
      color: '#FEF08A',
      emissive: '#F59E0B',
      emissiveIntensity: 0.25,
      roughness: 0.25
    });

    // Curved winding path of 11 WIDE floating platforms
    for (let i = 0; i <= 10; i++) {
      const x = Math.sin(i * 0.65) * 1.9;
      const z = -i * 4.3;
      const y = 0;
      platformPositions.push(new THREE.Vector3(x, y, z));

      const platHolder = new THREE.Group();
      platHolder.position.set(x, y, z);

      const radius = i === 0 || i === 10 ? 2.48 : 2.18;
      const baseGeo = new THREE.CylinderGeometry(radius, radius * 0.72, 0.72, 14);
      const baseMesh = new THREE.Mesh(baseGeo, platBaseMat);
      baseMesh.position.y = -0.08;
      baseMesh.receiveShadow = true;
      baseMesh.castShadow = true;
      platHolder.add(baseMesh);

      const topGeo = new THREE.CylinderGeometry(radius * 1.03, radius * 1.01, 0.18, 16);
      const topMesh = new THREE.Mesh(
        topGeo,
        i === 10 ? goldIceTopMat : platTopMat.clone()
      );
      topMesh.position.y = 0.28;
      topMesh.receiveShadow = true;
      platHolder.add(topMesh);

      // Decorative Rim Details (Flowers in Level 1 / Ice Crystals in Levels 2 & 3)
      const rimMeshes = [];
      for (let f = 0; f < 5; f++) {
        const angle = f * 1.25 + i;
        const rimDetail = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.16 + (f % 2) * 0.05, 0),
          platRimMat
        );
        rimDetail.scale.set(1.2, 0.75, 1.1);
        rimDetail.position.set(
          Math.cos(angle) * (radius * 0.86),
          0.38,
          Math.sin(angle) * (radius * 0.86)
        );
        platHolder.add(rimDetail);
        rimMeshes.push(rimDetail);
      }

      // Floating Beacon Gem on platforms 1..9
      if (i > 0 && i < 10) {
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.21, 0),
          new THREE.MeshStandardMaterial({
            color: '#FDE047',
            emissive: '#F59E0B',
            emissiveIntensity: 0.35,
            roughness: 0.2
          })
        );
        gem.position.set(0, 0.74, 0);
        platHolder.add(gem);
        platHolder.userData.gem = gem;
      }

      // Level 3 Frozen Bridge Slabs connecting consecutive platforms
      let bridgeMesh = null;
      if (i < 10) {
        const nextX = Math.sin((i + 1) * 0.65) * 1.9;
        const nextZ = -(i + 1) * 4.3;
        const midX = (nextX - x) * 0.5;
        const midZ = (nextZ - z) * 0.5;
        const dist = Math.hypot(nextX - x, nextZ - z);
        bridgeMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.14, Math.max(0.6, dist - radius * 1.45)),
          new THREE.MeshStandardMaterial({
            color: '#E0F2FE',
            emissive: '#38BDF8',
            emissiveIntensity: 0.35,
            roughness: 0.18,
            transparent: true,
            opacity: 0.9
          })
        );
        bridgeMesh.position.set(midX, 0.22, midZ);
        bridgeMesh.rotation.y = Math.atan2(nextX - x, nextZ - z);
        bridgeMesh.visible = false;
        platHolder.add(bridgeMesh);
      }

      // Goal Star Beacon & Golden Summit Arch on Platform 10
      if (i === 10) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.14, 14, 36, Math.PI),
          new THREE.MeshStandardMaterial({
            color: '#F59E0B',
            emissive: '#FBBF24',
            emissiveIntensity: 0.35,
            roughness: 0.22
          })
        );
        arch.position.y = 0.38;
        platHolder.add(arch);

        const finishStar = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.44, 0),
          new THREE.MeshStandardMaterial({
            color: '#FEF08A',
            emissive: '#F59E0B',
            emissiveIntensity: 0.55,
            roughness: 0.2
          })
        );
        finishStar.position.set(0, 2.55, 0);
        platHolder.add(finishStar);
        platHolder.userData.finishStar = finishStar;
      }

      platformsGroup.add(platHolder);
      platformMeshes.push({ holder: platHolder, topMesh, bridgeMesh, rimMeshes });
    }

    // Playful Water Splash Particles & Ripples (triggered on wrong answer!)
    const splashGroup = new THREE.Group();
    splashGroup.visible = false;
    scene.add(splashGroup);

    const splashDroplets = [];
    const dropletMat = new THREE.MeshStandardMaterial({
      color: '#E0F2FE',
      emissive: '#7DD3FC',
      emissiveIntensity: 0.25,
      roughness: 0.2
    });
    for (let dIdx = 0; dIdx < 16; dIdx++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), dropletMat);
      splashGroup.add(drop);
      splashDroplets.push({
        mesh: drop,
        angle: (dIdx / 16) * Math.PI * 2,
        speed: 1.4 + (dIdx % 4) * 0.35,
        vy: 3.2 + (dIdx % 3) * 0.7
      });
    }

    const splashRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.75, 28),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.y = -0.5;
    splashGroup.add(splashRing);

    // Soft Drifting Clouds
    const clouds = [];
    for (let c = 0; c < 10; c++) {
      const cloud = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.9,
        transparent: true,
        opacity: 0.92
      });
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.95 - p * 0.15, 14, 14), cloudMat);
        puff.position.set((p - 1) * 0.85, p === 1 ? 0.25 : 0, 0);
        cloud.add(puff);
      }
      cloud.position.set((c % 2 === 0 ? -1 : 1) * (9 + (c % 4) * 3.5), 9.0 + (c % 3) * 1.1, -c * 5.2 - 4);
      scene.add(cloud);
      clouds.push(cloud);
    }

    // Gentle Sparkling Snow / Pollen Particles
    const iceParticleGeo = new THREE.OctahedronGeometry(0.09, 0);
    const iceParticleMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.85
    });
    const iceParticles = [];
    for (let s = 0; s < 36; s++) {
      const pt = new THREE.Mesh(iceParticleGeo, iceParticleMat);
      pt.position.set(
        (Math.random() - 0.5) * 22,
        0.8 + Math.random() * 6.5,
        4 - Math.random() * 48
      );
      scene.add(pt);
      iceParticles.push({
        mesh: pt,
        speedY: 0.25 + Math.random() * 0.35,
        driftPhase: Math.random() * Math.PI * 2
      });
    }

    // ========================================================================
    // 3D CHARACTER BUILDERS: BATBUT (DUCKLING) & BINGU (PENGUIN)
    // ========================================================================
    const buildBatbut = () => {
      const group = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.55 });
      const tuftMat = new THREE.MeshStandardMaterial({ color: '#FEF08A', roughness: 0.5 });
      const beakMat = new THREE.MeshStandardMaterial({ color: '#FB923C', roughness: 0.35 });
      const cheekMat = new THREE.MeshStandardMaterial({ color: '#FDA4AF', roughness: 0.6 });
      const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
      const eyePupilMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.15 });

      // Chubby round body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), bodyMat);
      body.scale.set(1.06, 0.96, 1.02);
      body.position.y = 0.68;
      body.castShadow = true;
      group.add(body);

      // Cute tail puff
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 12), tuftMat);
      tail.position.set(0, 0.72, -0.66);
      tail.rotation.x = -Math.PI / 3;
      group.add(tail);

      // Head Group
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.46, 0.05);
      group.add(headGroup);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 24), bodyMat);
      head.scale.set(1.08, 0.96, 1.0);
      head.castShadow = true;
      headGroup.add(head);

      // Triple head feather tufts
      [-0.14, 0, 0.14].forEach((tx, i) => {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), tuftMat);
        tuft.scale.set(0.7, 1.85, 0.7);
        tuft.position.set(tx, 0.62 + (i === 1 ? 0.06 : 0), 0);
        tuft.rotation.z = -tx * 1.4;
        headGroup.add(tuft);
      });

      // Big Sparkling Kawaii Eyes
      const makeEye = (side) => {
        const eyeHolder = new THREE.Group();
        eyeHolder.position.set(side * 0.23, 0.08, 0.51);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), eyePupilMat);
        eyeHolder.add(pupil);
        const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeWhiteMat);
        shine1.position.set(0.035, 0.04, 0.095);
        eyeHolder.add(shine1);
        const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeWhiteMat);
        shine2.position.set(-0.03, -0.03, 0.1);
        eyeHolder.add(shine2);
        headGroup.add(eyeHolder);
        return eyeHolder;
      };
      const leftEye = makeEye(-1);
      const rightEye = makeEye(1);

      // Rosy Cheeks
      [-1, 1].forEach((side) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), cheekMat);
        cheek.scale.set(1.25, 0.65, 0.45);
        cheek.position.set(side * 0.37, -0.09, 0.47);
        headGroup.add(cheek);
      });

      // Cute Rounded Orange Beak
      const upperBeak = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), beakMat);
      upperBeak.scale.set(1.15, 0.52, 1.25);
      upperBeak.position.set(0, -0.11, 0.57);
      headGroup.add(upperBeak);

      const lowerBeak = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), beakMat);
      lowerBeak.scale.set(1.0, 0.38, 1.05);
      lowerBeak.position.set(0, -0.18, 0.53);
      headGroup.add(lowerBeak);

      // Small Wings
      const makeWing = (side) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), bodyMat);
        wing.scale.set(0.45, 1.25, 0.85);
        wing.position.set(side * 0.68, 0.72, 0.02);
        wing.rotation.z = side * 0.25;
        wing.castShadow = true;
        group.add(wing);
        return wing;
      };
      const leftWing = makeWing(-1);
      const rightWing = makeWing(1);

      // Tiny Orange Webbed Feet
      [-1, 1].forEach((side) => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), beakMat);
        foot.scale.set(1.05, 0.38, 1.45);
        foot.position.set(side * 0.28, 0.07, 0.14);
        foot.castShadow = true;
        group.add(foot);
      });

      return { group, headGroup, leftWing, rightWing, leftEye, rightEye };
    };

    const buildBingu = () => {
      const group = new THREE.Group();
      const coatMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.55 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.6 });
      const scarfMat = new THREE.MeshStandardMaterial({ color: '#6EE7B7', roughness: 0.45 });
      const beakMat = new THREE.MeshStandardMaterial({ color: '#FB923C', roughness: 0.35 });
      const cheekMat = new THREE.MeshStandardMaterial({ color: '#FDA4AF', roughness: 0.6 });
      const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
      const eyePupilMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.15 });

      // Chubby Round Penguin Body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 24), coatMat);
      body.scale.set(1.05, 0.98, 1.0);
      body.position.y = 0.72;
      body.castShadow = true;
      group.add(body);

      // Cream Belly Patch
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 22), bellyMat);
      belly.scale.set(0.95, 0.92, 0.65);
      belly.position.set(0, 0.68, 0.34);
      group.add(belly);

      // Pastel Mint Scarf
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.11, 12, 28), scarfMat);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.set(0, 1.18, 0.02);
      group.add(scarfRing);

      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.08), scarfMat);
      scarfTail.position.set(0.32, 0.96, 0.46);
      scarfTail.rotation.z = -0.22;
      group.add(scarfTail);

      // Head Group
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.54, 0.03);
      group.add(headGroup);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 24), coatMat);
      head.scale.set(1.08, 0.96, 1.0);
      head.castShadow = true;
      headGroup.add(head);

      // Crown Feather Tuft
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), coatMat);
      crown.scale.set(0.7, 1.8, 0.7);
      crown.position.set(0, 0.63, 0);
      crown.rotation.z = 0.25;
      headGroup.add(crown);

      // Heart-Shaped Cream Face Mask
      [-1, 1].forEach((side) => {
        const maskCircle = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), bellyMat);
        maskCircle.scale.set(1.0, 1.05, 0.45);
        maskCircle.position.set(side * 0.19, 0.04, 0.48);
        headGroup.add(maskCircle);
      });
      const lowerMask = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), bellyMat);
      lowerMask.scale.set(1.15, 0.75, 0.45);
      lowerMask.position.set(0, -0.14, 0.48);
      headGroup.add(lowerMask);

      // Big Sparkling Eyes
      const makeEye = (side) => {
        const eyeHolder = new THREE.Group();
        eyeHolder.position.set(side * 0.21, 0.08, 0.55);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), eyePupilMat);
        eyeHolder.add(pupil);
        const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), eyeWhiteMat);
        shine1.position.set(0.032, 0.035, 0.088);
        eyeHolder.add(shine1);
        const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeWhiteMat);
        shine2.position.set(-0.028, -0.028, 0.092);
        eyeHolder.add(shine2);
        headGroup.add(eyeHolder);
        return eyeHolder;
      };
      const leftEye = makeEye(-1);
      const rightEye = makeEye(1);

      // Rosy Cheeks
      [-1, 1].forEach((side) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), cheekMat);
        cheek.scale.set(1.25, 0.65, 0.45);
        cheek.position.set(side * 0.35, -0.09, 0.5);
        headGroup.add(cheek);
      });

      // Cute Orange Penguin Beak
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 14), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.scale.set(1.15, 1.0, 0.75);
      beak.position.set(0, -0.11, 0.64);
      headGroup.add(beak);

      // Cute Little Flipper Wings
      const makeFlipper = (side) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), coatMat);
        wing.scale.set(0.38, 1.35, 0.78);
        wing.position.set(side * 0.73, 0.76, 0.04);
        wing.rotation.z = side * 0.28;
        wing.castShadow = true;
        group.add(wing);
        return wing;
      };
      const leftWing = makeFlipper(-1);
      const rightWing = makeFlipper(1);

      // Tiny Orange Feet
      [-1, 1].forEach((side) => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), beakMat);
        foot.scale.set(1.05, 0.38, 1.45);
        foot.position.set(side * 0.29, 0.07, 0.16);
        foot.castShadow = true;
        group.add(foot);
      });

      return { group, headGroup, leftWing, rightWing, leftEye, rightEye };
    };

    const batbut = buildBatbut();
    const bingu = buildBingu();
    scene.add(batbut.group);
    scene.add(bingu.group);

    // ========================================================================
    // ANIMATION LOOP
    // ========================================================================
    const clock = new THREE.Clock();
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const st = stateRef.current;

      // COMPLETELY SWITCH ACTIVE 3D ENVIRONMENT GROUP PER LEVEL!
      const lvl = st.currentLevel || 1;
      level1Group.visible = lvl === 1;
      level2Group.visible = lvl === 2;
      level3Group.visible = lvl === 3;

      // Distinct Sky, Fog & Lake Colors per Level
      const targetSkyColor =
        lvl === 3 ? '#1E1B4B' : lvl === 2 ? '#CBEAFE' : '#7DD3FC';
      scene.background.lerp(new THREE.Color(targetSkyColor), 0.12);
      scene.fog.color.lerp(new THREE.Color(targetSkyColor), 0.12);

      const targetWaterColor =
        lvl === 3 ? '#312E81' : lvl === 2 ? '#0EA5E9' : '#06B6D4';
      waterMat.color.lerp(new THREE.Color(targetWaterColor), 0.12);
      lakeBed.material.color.set(lvl === 3 ? '#1E1B4B' : lvl === 2 ? '#0369A1' : '#0284C7');

      // Sun visible in Levels 1 & 2, twilight aurora sky in Level 3
      sunMesh.visible = lvl !== 3;
      sunMesh.material.color.set(lvl === 2 ? '#F0F9FF' : '#FEF9C3');

      // Platform Styling per Level (Green Tropical Islands vs Snow Ice Floes vs Glowing Summit Ice)
      const platTopTarget =
        lvl === 3 ? '#E0F2FE' : lvl === 2 ? '#F0F9FF' : '#4ADE80';
      const platBaseTarget =
        lvl === 3 ? '#6366F1' : lvl === 2 ? '#38BDF8' : '#B45309';
      const platRimTarget =
        lvl === 3 ? '#C084FC' : lvl === 2 ? '#BAE6FD' : '#FACC15';
      platBaseMat.color.lerp(new THREE.Color(platBaseTarget), 0.12);
      platRimMat.color.lerp(new THREE.Color(platRimTarget), 0.12);

      // Gentle Lake Ripples
      for (let i = 0; i < waterPosAttr.count; i++) {
        const vx = waterPosAttr.getX(i);
        const vy = waterPosAttr.getY(i);
        const wave = Math.sin(vx * 0.18 + t * 1.4) * 0.045 + Math.cos(vy * 0.18 + t * 1.1) * 0.045;
        waterPosAttr.setZ(i, waterBaseZ[i] + wave);
      }
      waterPosAttr.needsUpdate = true;

      // Level-Specific Ambient Animations
      if (lvl === 1) {
        l1Waterfalls.forEach((wf, idx) => {
          wf.material.emissiveIntensity = 0.3 + Math.sin(t * 5 + idx) * 0.1;
        });
      } else if (lvl === 2) {
        mountainReflections.forEach((refl, idx) => {
          refl.scale.x = 1 + Math.sin(t * 1.8 + idx) * 0.04;
        });
        icebergs.forEach((ib) => {
          ib.group.position.y = ib.baseY + Math.sin(t * 1.3 + ib.phase) * 0.06;
          ib.group.rotation.y = Math.sin(t * 0.35 + ib.phase) * 0.06;
        });
      } else if (lvl === 3) {
        auroraRibbons.forEach((rib, idx) => {
          rib.position.x = Math.sin(t * 0.5 + idx * 1.5) * 4.5;
          rib.material.opacity = 0.35 + Math.sin(t * 1.4 + idx) * 0.12;
        });
        l3Crystals.forEach((cr, idx) => {
          cr.rotation.y = t * 1.2 + idx;
          cr.position.y = 1.6 + Math.sin(t * 2 + idx) * 0.18;
        });
      }

      // Update Floating Platforms & Level 3 Frozen Bridges
      platformMeshes.forEach((pm, idx) => {
        if (idx < 10) {
          pm.topMesh.material.color.set(
            idx === st.platformIndex ? '#FEF08A' : platTopTarget
          );
        }
        if (pm.bridgeMesh) {
          pm.bridgeMesh.visible = lvl === 3;
        }
        pm.holder.position.y = Math.sin(t * 2 + idx * 0.7) * 0.045;
        if (pm.holder.userData.gem) {
          pm.holder.userData.gem.visible = idx > st.platformIndex;
          pm.holder.userData.gem.rotation.y = t * 2.2 + idx;
          pm.holder.userData.gem.position.y = 0.74 + Math.sin(t * 3 + idx) * 0.12;
        }
        if (pm.holder.userData.finishStar) {
          pm.holder.userData.finishStar.rotation.y = t * 1.8;
          pm.holder.userData.finishStar.position.y = 2.55 + Math.sin(t * 2.8) * 0.16;
        }
      });

      // Trigger Physical Parabolic Jump when jumpTrigger increments
      if (st.jumpTrigger !== st.lastJumpTrigger) {
        st.lastJumpTrigger = st.jumpTrigger;
        st.jumpProgress = 0;
        st.jumpFrom.copy(batbut.group.position);
        const targetPlat = platformPositions[Math.min(st.platformIndex, 10)];
        st.jumpTo.set(targetPlat.x - 0.72, 0.37, targetPlat.z + 0.15);
      }

      // Trigger Playful Water Splash when splashTrigger increments (wrong answer!)
      if (st.splashTrigger !== st.lastSplashTrigger) {
        st.lastSplashTrigger = st.splashTrigger;
        st.splashProgress = 0;
      }

      // Position Characters depending on Screen
      if (st.screen !== 'gameplay') {
        // Showcase Pose on Welcome / Lesson / Level Select / Results
        const heroPlat = platformPositions[0];
        batbut.group.position.set(heroPlat.x - 0.88, 0.37 + Math.abs(Math.sin(t * 3.2)) * 0.12, heroPlat.z + 0.35);
        batbut.group.rotation.set(0, 0.24 + Math.sin(t * 1.5) * 0.08, 0);

        bingu.group.position.set(heroPlat.x + 0.92, 0.37 + Math.abs(Math.cos(t * 3.0)) * 0.09, heroPlat.z + 0.3);
        bingu.group.rotation.set(0, -0.26 + Math.cos(t * 1.4) * 0.08, 0);

        // Framing keeps full bodies (including feet & head tufts) unobstructed with room for title & buttons
        const targetCamPos = new THREE.Vector3(0, 2.55, 6.25);
        camera.position.lerp(targetCamPos, 0.06);
        camera.lookAt(0, 1.38, 0);
      } else {
        // Gameplay Platform Progression (Both stand comfortably on the WIDE island!)
        const targetPlat = platformPositions[Math.min(st.platformIndex, 10)];

        if (st.splashProgress < 1) {
          // Playful tumble into the water and hop right back onto the wide island!
          st.splashProgress = Math.min(1, st.splashProgress + dt * 0.78); // ~1.28s comical splash
          const sp = st.splashProgress;

          // First half (0 -> 0.55): arc outward into the pond; Second half (0.55 -> 1): pop back onto platform
          let waterFactor = 0;
          if (sp < 0.28) {
            waterFactor = sp / 0.28; // Jumping off edge into water
          } else if (sp < 0.72) {
            waterFactor = 1; // Bobbing in the water!
          } else {
            waterFactor = 1 - (sp - 0.72) / 0.28; // Hopping back onto the wide platform
          }

          const arcHop = sp < 0.28
            ? Math.sin((sp / 0.28) * Math.PI) * 0.85
            : sp > 0.72
            ? Math.sin(((sp - 0.72) / 0.28) * Math.PI) * 1.15
            : Math.sin(t * 18) * 0.08;

          const baseSurfaceY = THREE.MathUtils.lerp(0.37, -0.58, waterFactor);
          batbut.group.position.set(
            targetPlat.x - 0.72 - waterFactor * 1.45,
            baseSurfaceY + arcHop,
            targetPlat.z + 0.2 + waterFactor * 1.35
          );
          bingu.group.position.set(
            targetPlat.x + 0.78 + waterFactor * 1.45,
            baseSurfaceY + arcHop * 0.9,
            targetPlat.z + 0.2 + waterFactor * 1.35
          );

          // Cute comical wobble while splashing
          batbut.group.rotation.z = Math.sin(sp * Math.PI * 4) * 0.35;
          bingu.group.rotation.z = -Math.sin(sp * Math.PI * 4) * 0.35;

          // Animate water splash droplets & expanding ripple when hitting water (sp between 0.22 and 0.75)
          if (sp >= 0.22 && sp <= 0.78) {
            const localT = (sp - 0.22) / 0.56;
            splashGroup.visible = true;
            splashGroup.position.set(targetPlat.x, -0.52, targetPlat.z + 1.55);
            splashRing.scale.setScalar(1 + localT * 3.8);
            splashRing.material.opacity = Math.max(0, 0.85 * (1 - localT));
            splashDroplets.forEach((dr) => {
              const r = dr.speed * localT * 1.6;
              dr.mesh.position.set(
                Math.cos(dr.angle) * r,
                Math.max(0, dr.vy * localT - 4.9 * localT * localT),
                Math.sin(dr.angle) * r
              );
            });
          } else {
            splashGroup.visible = false;
          }
        } else {
          splashGroup.visible = false;
          batbut.group.rotation.z = THREE.MathUtils.lerp(batbut.group.rotation.z, 0, 0.2);
          bingu.group.rotation.z = THREE.MathUtils.lerp(bingu.group.rotation.z, 0, 0.2);

          if (st.jumpProgress < 1) {
            st.jumpProgress = Math.min(1, st.jumpProgress + dt * 1.35); // ~0.74s clear, dramatic leap!
            const p = st.jumpProgress;
            const ease = p * (2 - p);
            batbut.group.position.x = THREE.MathUtils.lerp(st.jumpFrom.x, st.jumpTo.x, ease);
            batbut.group.position.z = THREE.MathUtils.lerp(st.jumpFrom.z, st.jumpTo.z, ease);
            // High dramatic parabolic arc so the forward leap across water is super obvious
            batbut.group.position.y = 0.37 + Math.sin(p * Math.PI) * 2.35;
            batbut.group.rotation.y = Math.PI; // Facing forward along path
            // Happy mid-air wing flap
            batbut.leftWing.rotation.z = Math.sin(p * Math.PI * 6) * 0.85 + 0.55;
            batbut.rightWing.rotation.z = -Math.sin(p * Math.PI * 6) * 0.85 - 0.55;
          } else {
            // Batbut stands firmly on the left-center of the wide island
            batbut.group.position.set(targetPlat.x - 0.72, 0.37, targetPlat.z + 0.15);
            batbut.group.rotation.y = THREE.MathUtils.lerp(batbut.group.rotation.y, 0.22, 0.1);
          }

          // Bingu hops along right behind Batbut onto the same wide island!
          const binguTargetX = targetPlat.x + 0.78;
          const binguTargetZ = targetPlat.z + 0.18;
          const distToBinguGoal = Math.hypot(
            binguTargetX - bingu.group.position.x,
            binguTargetZ - bingu.group.position.z
          );
          bingu.group.position.x = THREE.MathUtils.lerp(bingu.group.position.x, binguTargetX, 0.085);
          bingu.group.position.z = THREE.MathUtils.lerp(bingu.group.position.z, binguTargetZ, 0.085);
          const hopBounce = distToBinguGoal > 0.18 ? Math.abs(Math.sin(t * 14)) * 0.95 : Math.sin(t * 3.5) * 0.05;
          bingu.group.position.y = 0.37 + hopBounce;
          bingu.group.rotation.y = distToBinguGoal > 0.18 ? Math.PI : -0.26;
        }

        // Elevated angled camera so both characters' full bodies (head tuft to feet) and the stepping stones ahead stay clearly visible
        const camGoal = new THREE.Vector3(
          targetPlat.x * 0.35 + 2.35,
          3.95,
          targetPlat.z + 8.15
        );
        camera.position.lerp(camGoal, 0.07);
        camera.lookAt(targetPlat.x * 0.3, 1.35, targetPlat.z - 3.6);
      }

      // Character Expressive Animations (Batbut)
      const bState = st.batbutState;
      if (bState === 'happy' || bState === 'excited') {
        batbut.group.position.y += Math.abs(Math.sin(t * 9)) * 0.25;
        batbut.leftWing.rotation.z = Math.sin(t * 16) * 0.8 + 0.5;
        batbut.rightWing.rotation.z = -Math.sin(t * 16) * 0.8 - 0.5;
        batbut.headGroup.rotation.z = Math.sin(t * 8) * 0.12;
        if (bState === 'excited') batbut.group.rotation.y += dt * 5;
      } else if (bState === 'confused') {
        batbut.headGroup.rotation.z = Math.sin(t * 4) * 0.28 + 0.2;
        batbut.headGroup.rotation.x = 0.05;
        batbut.leftWing.rotation.z = 0.15;
        batbut.rightWing.rotation.z = -0.15;
      } else if (bState === 'sad') {
        batbut.headGroup.rotation.x = 0.32;
        batbut.headGroup.rotation.z = Math.sin(t * 3) * 0.08;
        batbut.leftWing.rotation.z = 0.05;
        batbut.rightWing.rotation.z = -0.05;
      } else {
        // Idle breathing & subtle wing flutter
        batbut.headGroup.rotation.x = Math.sin(t * 2.2) * 0.05;
        batbut.headGroup.rotation.z = Math.cos(t * 1.8) * 0.05;
        batbut.leftWing.rotation.z = Math.sin(t * 3) * 0.14 + 0.18;
        batbut.rightWing.rotation.z = -Math.sin(t * 3) * 0.14 - 0.18;
      }

      // Eye Blinking every ~3.5 seconds
      const blink = Math.sin(t * 1.8) > 0.985 ? 0.12 : 1;
      batbut.leftEye.scale.y = blink;
      batbut.rightEye.scale.y = blink;
      bingu.leftEye.scale.y = blink;
      bingu.rightEye.scale.y = blink;

      // Character Expressive Animations (Bingu)
      const gState = st.binguState;
      if (gState === 'happy' || gState === 'celebrating') {
        bingu.group.position.y += Math.abs(Math.sin(t * 8.5)) * 0.22;
        bingu.leftWing.rotation.z = Math.sin(t * 15) * 0.75 + 0.65;
        bingu.rightWing.rotation.z = -Math.sin(t * 15) * 0.75 - 0.65;
        bingu.headGroup.rotation.z = Math.cos(t * 7) * 0.14;
      } else if (gState === 'encouraging' || gState === 'explaining') {
        bingu.leftWing.rotation.z = 0.85 + Math.sin(t * 5) * 0.15; // Raised encouraging flipper
        bingu.rightWing.rotation.z = -0.2;
        bingu.headGroup.rotation.z = -0.1;
      } else if (gState === 'surprised') {
        bingu.leftWing.rotation.z = 0.9;
        bingu.rightWing.rotation.z = -0.9;
        bingu.headGroup.rotation.x = -0.12;
      } else {
        // Friendly waving idle
        bingu.leftWing.rotation.z = 0.45 + Math.sin(t * 4.5) * 0.35;
        bingu.rightWing.rotation.z = -0.2 - Math.sin(t * 2.5) * 0.08;
        bingu.headGroup.rotation.x = Math.sin(t * 2.0) * 0.05;
        bingu.headGroup.rotation.z = Math.sin(t * 1.7) * 0.06;
      }

      // Environmental Ambient Animations
      clouds.forEach((cl, i) => {
        cl.position.x += Math.sin(t * 0.15 + i) * 0.004;
      });
      iceParticles.forEach((ip) => {
        ip.mesh.rotation.y += dt * 1.6;
        ip.mesh.rotation.x += dt * 1.1;
        ip.mesh.position.y -= ip.speedY * dt;
        ip.mesh.position.x += Math.sin(t * 1.2 + ip.driftPhase) * 0.006;
        if (ip.mesh.position.y < -0.2) {
          ip.mesh.position.y = 6.8;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    // Responsive Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full" />;
};

// ============================================================================
// 5. CONSISTENT MASCOT BADGE AVATARS (SVG FOR DIALOGUE BUBBLES & CARDS)
// ============================================================================
const BatbutAvatar = ({ size = 48 }) => (
  <svg width={size} height={size} viewBox="0 0 80 80" className="shrink-0 drop-shadow">
    <circle cx="40" cy="40" r="38" fill="#FEF9C3" stroke="#FACC15" strokeWidth="3" />
    {/* Cute three-feather tuft */}
    <ellipse cx="34" cy="17" rx="3.2" ry="6.5" transform="rotate(-18 34 17)" fill="#FDE047" />
    <ellipse cx="40" cy="15" rx="3.5" ry="7.5" fill="#FDE047" />
    <ellipse cx="46" cy="17" rx="3.2" ry="6.5" transform="rotate(18 46 17)" fill="#FDE047" />
    {/* Chubby golden yellow head */}
    <ellipse cx="40" cy="44" rx="26" ry="24" fill="#FDE047" />
    {/* Big sparkling kawaii eyes */}
    <circle cx="30" cy="39" r="5.8" fill="#1E293B" />
    <circle cx="50" cy="39" r="5.8" fill="#1E293B" />
    <circle cx="31.8" cy="37" r="2.2" fill="#FFFFFF" />
    <circle cx="51.8" cy="37" r="2.2" fill="#FFFFFF" />
    {/* Soft rosy cheeks */}
    <ellipse cx="23" cy="46.5" rx="4.8" ry="2.8" fill="#FDA4AF" />
    <ellipse cx="57" cy="46.5" rx="4.8" ry="2.8" fill="#FDA4AF" />
    {/* Cute rounded orange beak */}
    <ellipse cx="40" cy="48.5" rx="9.5" ry="5.5" fill="#FB923C" />
    <path d="M33 48.5 Q40 52.5 47 48.5" stroke="#EA580C" strokeWidth="1.8" fill="none" />
  </svg>
);

const BinguAvatar = ({ size = 48 }) => (
  <svg width={size} height={size} viewBox="0 0 80 80" className="shrink-0 drop-shadow">
    <circle cx="40" cy="40" r="38" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="3" />
    {/* Crown feather */}
    <ellipse cx="40" cy="15" rx="3" ry="6" transform="rotate(-15 40 15)" fill="#1E293B" />
    {/* Chubby penguin head */}
    <ellipse cx="40" cy="43" rx="26" ry="24" fill="#1E293B" />
    {/* Heart face mask */}
    <circle cx="31.5" cy="41" r="11.5" fill="#FFFBEB" />
    <circle cx="48.5" cy="41" r="11.5" fill="#FFFBEB" />
    <ellipse cx="40" cy="50" rx="17" ry="13.5" fill="#FFFBEB" />
    {/* Big sparkling eyes */}
    <circle cx="31.5" cy="39" r="5.2" fill="#0F172A" />
    <circle cx="48.5" cy="39" r="5.2" fill="#0F172A" />
    <circle cx="33.2" cy="37.2" r="2" fill="#FFFFFF" />
    <circle cx="50.2" cy="37.2" r="2" fill="#FFFFFF" />
    {/* Soft rosy cheeks */}
    <ellipse cx="24" cy="46.5" rx="4.2" ry="2.5" fill="#FDA4AF" />
    <ellipse cx="56" cy="46.5" rx="4.2" ry="2.5" fill="#FDA4AF" />
    {/* Cute rounded orange beak */}
    <polygon points="34,47 46,47 40,55" fill="#FB923C" />
    {/* Mint scarf */}
    <path d="M21 61 Q40 68 59 61" stroke="#6EE7B7" strokeWidth="6.5" strokeLinecap="round" fill="none" />
  </svg>
);

// ============================================================================
// 6. MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  useEffect(() => {
    injectFontsAndStyles();
  }, []);

  // Navigation & Audio State
  const [screen, setScreen] = useState('welcome'); // 'welcome' | 'learn' | 'levels' | 'gameplay' | 'levelComplete' | 'finalResults' | 'review'
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [muted, setMuted] = useState(false);

  // Persistent Progress State (LocalStorage)
  const [unlockedLevels, setUnlockedLevels] = useState(() => {
    try {
      const saved = localStorage.getItem('bb_sharf_unlocked');
      return saved ? JSON.parse(saved) : [1];
    } catch {
      return [1];
    }
  });

  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(localStorage.getItem('bb_sharf_best_score')) || 0;
    } catch {
      return 0;
    }
  });

  const [levelBestScores, setLevelBestScores] = useState(() => {
    try {
      const saved = localStorage.getItem('bb_sharf_level_scores');
      return saved ? JSON.parse(saved) : { 1: 0, 2: 0, 3: 0 };
    } catch {
      return { 1: 0, 2: 0, 3: 0 };
    }
  });

  // Gameplay State
  const [currentLevel, setCurrentLevel] = useState(1);
  const [questionIdx, setQuestionIdx] = useState(0); // 0..9 within level
  const [platformIdx, setPlatformIdx] = useState(0); // 0..10 visual stone
  const [jumpTrigger, setJumpTrigger] = useState(0);
  const [splashTrigger, setSplashTrigger] = useState(0);

  const [score, setScore] = useState(0);
  const [totalAdventureScore, setTotalAdventureScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(20);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);

  // Feedback & Mascot Expressions
  const [selectedOption, setSelectedOption] = useState(null);
  const [feedback, setFeedback] = useState(null); // null | { isCorrect, titleAr, subtitleId, explanation, pointsEarned, isTimeout }
  const [gameOverModal, setGameOverModal] = useState(false);
  const [answerHistory, setAnswerHistory] = useState([]);

  const [batbutState, setBatbutState] = useState('idle');
  const [binguState, setBinguState] = useState('idle');

  // Learning Screen Interactive Card Highlight
  const [activeLessonTab, setActiveLessonTab] = useState(0);

  // Filtered Questions for Current Level
  const levelQuestions = useMemo(
    () => QUESTIONS_DB.filter((q) => q.level === currentLevel),
    [currentLevel]
  );
  const currentQuestion = levelQuestions[questionIdx] || levelQuestions[0];

  // Toggle Mute
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.setMuted(next);
    if (!next) {
      soundFX.click();
      soundFX.startBGM();
    }
  };

  // Save Progress Helper
  const persistStats = (newScore, lvl, nextUnlocked) => {
    const updatedBest = Math.max(bestScore, newScore);
    setBestScore(updatedBest);
    try {
      localStorage.setItem('bb_sharf_best_score', String(updatedBest));
    } catch {}

    setLevelBestScores((prev) => {
      const updated = { ...prev, [lvl]: Math.max(prev[lvl] || 0, newScore) };
      try {
        localStorage.setItem('bb_sharf_level_scores', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (nextUnlocked) {
      setUnlockedLevels(nextUnlocked);
      try {
        localStorage.setItem('bb_sharf_unlocked', JSON.stringify(nextUnlocked));
      } catch {}
    }
  };

  // Start a Specific Level
  const startLevel = (lvlId, resetTotal = false) => {
    soundFX.click();
    soundFX.startBGM();
    setCurrentLevel(lvlId);
    setQuestionIdx(0);
    setPlatformIdx(0);
    setScore(0);
    if (resetTotal) {
      setTotalAdventureScore(0);
      setAnswerHistory([]);
    }
    setLives(3);
    setTimeLeft(20);
    setCorrectCount(0);
    setIncorrectCount(0);
    setSelectedOption(null);
    setFeedback(null);
    setGameOverModal(false);
    setBatbutState('idle');
    setBinguState('encouraging');
    setScreen('gameplay');
  };

  // 20-Second Countdown Timer during Active Question
  useEffect(() => {
    if (screen !== 'gameplay' || feedback !== null || gameOverModal) return;

    if (timeLeft <= 0) {
      handleAnswerSelect(-1, true);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, timeLeft, feedback, gameOverModal]);

  // Handle Player Answer Submission
  const handleAnswerSelect = (optIdx, isTimeout = false) => {
    if (feedback !== null || gameOverModal) return;

    setSelectedOption(optIdx);
    const isCorrect = !isTimeout && optIdx === currentQuestion.correctIndex;
    const elapsed = 20 - timeLeft;

    // Record for Final Review
    setAnswerHistory((prev) => [
      ...prev.filter((item) => item.question.id !== currentQuestion.id),
      {
        question: currentQuestion,
        userOptionIndex: optIdx,
        isCorrect,
        isTimeout
      }
    ]);

    if (isCorrect) {
      soundFX.correct();
      soundFX.jump();

      const speedBonus = elapsed <= 5 ? 50 : 0;
      const earned = 100 + speedBonus;
      const nextScore = score + earned;
      setScore(nextScore);
      setTotalAdventureScore((prev) => prev + earned);
      setCorrectCount((prev) => prev + 1);

      // Jump Batbut to the next platform!
      setPlatformIdx((prev) => Math.min(10, prev + 1));
      setJumpTrigger((prev) => prev + 1);
      setBatbutState('happy');
      setBinguState('celebrating');

      setFeedback({
        isCorrect: true,
        titleAr: 'أَحْسَنْتَ! إِجَابَةٌ صَحِيحَةٌ!',
        subtitleId: speedBonus > 0
          ? `Hebat! Jawabanmu benar + Bonus Kecepatan (+${earned} poin)!`
          : `Hebat! Jawabanmu benar (+${earned} poin)!`,
        explanation: currentQuestion.explanation,
        pointsEarned: earned
      });
    } else {
      soundFX.incorrect();
      soundFX.splash();
      const remainingLives = lives - 1;
      setLives(remainingLives);
      setIncorrectCount((prev) => prev + 1);
      setSplashTrigger((prev) => prev + 1);
      setBatbutState(remainingLives <= 0 ? 'sad' : 'confused');
      setBinguState('surprised');

      setFeedback({
        isCorrect: false,
        titleAr: 'حَاوِلْ مَرَّةً أُخْرَى!',
        subtitleId: isTimeout
          ? 'Byuur! Waktu habis! Yuk simak penjelasan Bingu agar makin paham.'
          : 'Byuur! Jawaban belum tepat sehingga tercebur ke air. Yuk belajar bersama Bingu!',
        explanation: currentQuestion.explanation,
        pointsEarned: 0,
        outOfLives: remainingLives <= 0
      });
    }
  };

  // Advance to Next Question or Finish Level
  const handleNextStep = () => {
    soundFX.click();

    if (feedback?.outOfLives) {
      setFeedback(null);
      setGameOverModal(true);
      setBatbutState('sad');
      setBinguState('encouraging');
      return;
    }

    if (questionIdx + 1 < levelQuestions.length) {
      setQuestionIdx((prev) => prev + 1);
      setSelectedOption(null);
      setFeedback(null);
      setTimeLeft(20);
      setBatbutState('idle');
      setBinguState('idle');
    } else {
      // Completed All 10 Questions in Level!
      soundFX.levelComplete();
      const levelBonus = 200;
      const finalLevelScore = score + levelBonus;
      setScore(finalLevelScore);
      setTotalAdventureScore((prev) => prev + levelBonus);

      const nextLvl = currentLevel + 1;
      const updatedUnlocked =
        nextLvl <= 3 && !unlockedLevels.includes(nextLvl)
          ? [...unlockedLevels, nextLvl]
          : unlockedLevels;

      persistStats(finalLevelScore, currentLevel, updatedUnlocked);
      setFeedback(null);
      setBatbutState('excited');
      setBinguState('celebrating');
      setScreen('levelComplete');
    }
  };

  // Compute Achievement Rank for Final Results
  const getAchievementInfo = (pct) => {
    if (pct >= 90) {
      return {
        arabic: 'بَطَلُ الصَّرْفِ',
        english: 'Sharf Master',
        desc: 'Luar biasa! Kamu menguasai pola Mizan Sharfi dengan sangat gemilang!',
        color: 'from-amber-400 to-yellow-500'
      };
    }
    if (pct >= 75) {
      return {
        arabic: 'طَالِبٌ مُجْتَهِدٌ',
        english: 'Diligent Learner',
        desc: 'Hebat sekali! Pemahamanmu tentang pola kata Arab sudah sangat kuat.',
        color: 'from-emerald-400 to-teal-500'
      };
    }
    if (pct >= 60) {
      return {
        arabic: 'طَالِبٌ نَاشِئٌ',
        english: 'Emerging Learner',
        desc: 'Bagus! Terus berlatih bersama Batbut dan Bingu agar semakin mahir.',
        color: 'from-sky-400 to-blue-500'
      };
    }
    return {
      arabic: 'لِنَتَعَلَّمْ مَرَّةً أُخْرَى',
      english: "Let's Learn Again",
      desc: 'Jangan menyerah! Buka materi belajar sebentar lalu coba petualangan lagi.',
      color: 'from-orange-400 to-rose-400'
    };
  };

  // ==========================================================================
  // RENDER UI OVERLAYS ON TOP OF THE LIVE 3D WORLD
  // ==========================================================================
  return (
    <div className="relative w-full h-screen overflow-hidden select-none font-ui bg-sky-200 text-slate-800">
      {/* FULLSCREEN 3D ANIMATED SCENE */}
      <div className="absolute inset-0 z-0">
        <ThreeAdventureCanvas
          screen={screen}
          currentLevel={currentLevel}
          platformIndex={platformIdx}
          batbutState={batbutState}
          binguState={binguState}
          jumpTrigger={jumpTrigger}
          splashTrigger={splashTrigger}
        />
      </div>

      {/* TOP BAR (ALWAYS ACCESSIBLE SOUND & QUICK NAVIGATION) */}
      <header className="relative z-20 flex items-center justify-between px-4 py-3 md:px-6 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          {screen !== 'welcome' && (
            <button
              onClick={() => {
                soundFX.click();
                setBatbutState('idle');
                setBinguState('idle');
                setScreen('welcome');
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-amber-50/90 hover:bg-white border-2 border-amber-300 shadow-md text-amber-900 font-semibold text-sm transition active:scale-95"
              title="Kembali ke Beranda"
            >
              <Home className="w-4 h-4 text-amber-600" />
              <span className="hidden sm:inline">Beranda</span>
            </button>
          )}
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-amber-50/85 backdrop-blur-md border border-amber-200 shadow-sm">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold text-slate-600">Skor Terbaik:</span>
            <span className="text-sm font-bold text-amber-700">{bestScore}</span>
          </div>
        </div>

        {/* Sound Toggle Button */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={toggleMute}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-50/90 hover:bg-white border-2 border-amber-300 shadow-md text-amber-900 font-semibold text-sm transition active:scale-95"
            aria-label={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
          >
            {muted ? (
              <>
                <VolumeX className="w-5 h-5 text-rose-500" />
                <span className="hidden sm:inline text-rose-600">Suara Mati</span>
              </>
            ) : (
              <>
                <Volume2 className="w-5 h-5 text-emerald-600" />
                <span className="hidden sm:inline text-emerald-700">Suara Aktif</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ====================================================================
          SCREEN 1: WELCOME / LANDING PAGE
      ==================================================================== */}
      {screen === 'welcome' && (
        <main className="relative z-10 flex flex-col justify-between h-[calc(100vh-64px)] px-4 pb-4 md:px-8 pointer-events-none">
          {/* Compact Top Title Banner so Batbut & Bingu stand tall and unobstructed */}
          <div className="max-w-3xl mx-auto text-center mt-0.5 animate-pop pointer-events-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-100/95 border border-amber-300 text-amber-800 text-[11px] sm:text-xs font-bold shadow-sm mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Petualangan Belajar Ilmu Sharf untuk Pemula</span>
            </div>

            <div className="bg-amber-50/88 backdrop-blur-md border-2 border-amber-200/90 rounded-3xl px-4 py-2.5 sm:px-5 sm:py-3 shadow-lg">
              <h1
                lang="ar"
                className="font-arabic text-xl sm:text-3xl md:text-[2.2rem] font-bold text-amber-900 drop-shadow-sm"
              >
                مُغَامَرَاتُ بَطْبُوطٍ وَبِنْغُو فِي عَالَمِ الصَّرْفِ
              </h1>
              <h2 className="text-xs sm:text-base font-bold text-teal-800 mt-0.5">
                BATBUT &amp; BINGU ADVENTURE: THE WORLD OF ARABIC MORPHOLOGY
              </h2>
              <p className="text-[11px] sm:text-xs text-amber-700 font-medium">
                &ldquo;Learn Arabic Morphology Through a Fun Adventure!&rdquo;
              </p>
            </div>
          </div>

          {/* Bottom Welcome Dialogue & Action Buttons (Compact height to preserve full character showcase) */}
          <div className="max-w-4xl w-full mx-auto space-y-2 pointer-events-auto">
            {/* Mascot Dialogue Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {/* Batbut Dialogue */}
              <div className="flex items-center gap-2.5 bg-yellow-50/92 backdrop-blur-md border-2 border-yellow-300 rounded-2xl px-3 py-2 shadow-md">
                <BatbutAvatar size={42} />
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                    بَطْبُوط • Batbut
                  </span>
                  <p lang="ar" className="font-arabic text-base sm:text-lg font-bold text-slate-900 leading-tight">
                    مَرْحَبًا! هَيَّا نَتَعَلَّمُ الصَّرْفَ مَعًا!
                  </p>
                  <p className="text-[11px] text-slate-600 font-medium">
                    Halo! Ayo belajar Sharf bersama!
                  </p>
                </div>
              </div>

              {/* Bingu Dialogue */}
              <div className="flex items-center gap-2.5 bg-sky-50/92 backdrop-blur-md border-2 border-sky-300 rounded-2xl px-3 py-2 shadow-md">
                <BinguAvatar size={42} />
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
                    بِنْغُو • Bingu
                  </span>
                  <p lang="ar" className="font-arabic text-base sm:text-lg font-bold text-slate-900 leading-tight">
                    أَهْلًا بِكَ! هَلْ أَنْتَ مُسْتَعِدٌّ لِلْمُغَامَرَةِ؟
                  </p>
                  <p className="text-[11px] text-slate-600 font-medium">
                    Selamat datang! Apakah kamu siap berpetualang?
                  </p>
                </div>
              </div>
            </div>

            {/* Primary Navigation Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => {
                  soundFX.click();
                  soundFX.startBGM();
                  setBinguState('happy');
                  setBatbutState('happy');
                  setScreen('levels');
                }}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-orange-500/30 border-b-4 border-orange-700 transition transform hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>START ADVENTURE</span>
              </button>

              <button
                onClick={() => {
                  soundFX.click();
                  setBinguState('explaining');
                  setScreen('learn');
                }}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 hover:from-emerald-300 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-teal-600/25 border-b-4 border-teal-800 transition transform hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>LEARN FIRST</span>
              </button>

              <button
                onClick={() => {
                  soundFX.click();
                  setShowHowToPlay(true);
                }}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-50/95 hover:bg-white text-amber-900 font-bold text-xs sm:text-sm shadow-md border-2 border-amber-300 transition transform hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
                <span>HOW TO PLAY</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* HOW TO PLAY MODAL */}
      {showHowToPlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-amber-50 border-4 border-amber-300 rounded-3xl max-w-lg w-full p-6 shadow-2xl animate-pop space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BinguAvatar size={44} />
                <div>
                  <h3 className="text-xl font-extrabold text-amber-900">Cara Bermain</h3>
                  <p className="text-xs text-slate-600">Panduan singkat dari Bingu &amp; Batbut</p>
                </div>
              </div>
              <button
                onClick={() => {
                  soundFX.click();
                  setShowHowToPlay(false);
                }}
                className="p-2 rounded-xl bg-amber-200/70 hover:bg-amber-200 text-amber-900 font-bold"
              >
                ✕
              </button>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700 bg-white/80 p-4 rounded-2xl border border-amber-200">
              <li className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold">1</span>
                <span>Pelajari pola dasar <strong>Mizan Sharfi (ف – ع – ل)</strong> di menu <em>Learn First</em> sebelum mulai.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-800 font-bold">2</span>
                <span>Pilih salah satu dari <strong>4 jawaban</strong> dalam waktu <strong>20 detik</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-bold">3</span>
                <span>Jawaban benar membuat <strong>Batbut melompat</strong> ke pulau berikutnya (+100 poin, +50 bonus jika &le; 5 detik!).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 font-bold">4</span>
                <span>Kamu memiliki <strong>3 nyawa</strong> per level. Jika salah, Bingu akan memberikan penjelasan singkat.</span>
              </li>
            </ul>

            <button
              onClick={() => {
                soundFX.click();
                setShowHowToPlay(false);
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-white font-extrabold shadow-md hover:brightness-105 transition"
            >
              Siap Berpetualang!
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          SCREEN 2: LEARNING MATERIAL (مَا هُوَ الْمِيزَانُ الصَّرْفِيُّ؟)
      ==================================================================== */}
      {screen === 'learn' && (
        <main className="relative z-10 flex items-center justify-center h-[calc(100vh-64px)] px-4 pb-4">
          <div className="bg-amber-50/95 backdrop-blur-md border-4 border-amber-300 rounded-3xl max-w-4xl w-full max-h-full overflow-y-auto p-5 sm:p-7 shadow-2xl animate-pop space-y-5">
            {/* Lesson Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-amber-200 pb-4">
              <div className="flex items-center gap-3">
                <BinguAvatar size={56} />
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-100 px-2.5 py-0.5 rounded-full">
                    Materi Pengantar Sharf
                  </span>
                  <h2 lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold text-amber-950 mt-0.5">
                    مَا هُوَ الْمِيزَانُ الصَّرْفِيُّ؟
                  </h2>
                </div>
              </div>
              <button
                onClick={() => {
                  soundFX.click();
                  setScreen('welcome');
                }}
                className="self-start sm:self-center flex items-center gap-1 text-sm font-bold text-amber-800 hover:text-amber-950 bg-amber-200/70 px-3 py-1.5 rounded-xl"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
            </div>

            {/* Core Concept Box */}
            <div className="bg-white/90 rounded-2xl p-4 sm:p-5 border-2 border-emerald-200 shadow-sm space-y-3">
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                <strong className="text-teal-800">Wazan (الْوَزْنُ)</strong> adalah pola timbangan kata dalam bahasa Arab yang digunakan untuk mengenali struktur dan makna kata. Huruf dasar timbangan morfologi adalah:
              </p>

              {/* ف - ع - ل Scale Cards */}
              <div className="grid grid-cols-3 gap-3 text-center pt-1" dir="rtl">
                <div className="bg-gradient-to-b from-yellow-100 to-amber-100 border-2 border-amber-300 rounded-2xl p-3 shadow-sm">
                  <div lang="ar" className="font-arabic text-3xl sm:text-4xl font-bold text-amber-900">ف</div>
                  <div dir="ltr" className="text-xs sm:text-sm font-bold text-amber-800 mt-1">Huruf Asli ke-1</div>
                </div>
                <div className="bg-gradient-to-b from-emerald-100 to-teal-100 border-2 border-emerald-300 rounded-2xl p-3 shadow-sm">
                  <div lang="ar" className="font-arabic text-3xl sm:text-4xl font-bold text-teal-900">ع</div>
                  <div dir="ltr" className="text-xs sm:text-sm font-bold text-teal-800 mt-1">Huruf Asli ke-2</div>
                </div>
                <div className="bg-gradient-to-b from-sky-100 to-blue-100 border-2 border-sky-300 rounded-2xl p-3 shadow-sm">
                  <div lang="ar" className="font-arabic text-3xl sm:text-4xl font-bold text-sky-900">ل</div>
                  <div dir="ltr" className="text-xs sm:text-sm font-bold text-sky-800 mt-1">Huruf Asli ke-3</div>
                </div>
              </div>

              {/* Letter-by-Letter Correspondence: كَتَبَ = فَعَلَ */}
              <div className="bg-amber-100/70 rounded-2xl p-3.5 border border-amber-300">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="text-xs sm:text-sm font-bold text-amber-900">Contoh Timbangan:</span>
                  <span lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold text-teal-800 bg-white px-4 py-1 rounded-xl border border-amber-300">
                    كَتَبَ = فَعَلَ
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 max-w-md mx-auto mt-3 text-center" dir="rtl">
                  <div className="bg-white rounded-xl py-1.5 px-2 border border-amber-200 font-arabic text-lg sm:text-xl font-bold text-slate-800">
                    ك = ف
                  </div>
                  <div className="bg-white rounded-xl py-1.5 px-2 border border-amber-200 font-arabic text-lg sm:text-xl font-bold text-slate-800">
                    ت = ع
                  </div>
                  <div className="bg-white rounded-xl py-1.5 px-2 border border-amber-200 font-arabic text-lg sm:text-xl font-bold text-slate-800">
                    ب = ل
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Pattern Explorer Tabs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span>Klik Pola Wazan untuk Melihat Contoh &amp; Artinya:</span>
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2.5" dir="rtl">
                {[
                  {
                    wazan: 'فَعَلَ',
                    label: 'Fi’il Madhi (Kata Kerja)',
                    examples: 'كَتَبَ – نَصَرَ – جَلَسَ',
                    focusWord: 'كَتَبَ',
                    meaning: 'كَتَبَ = telah menulis'
                  },
                  {
                    wazan: 'فَاعِلٌ',
                    label: 'Isim Fa’il (Pelaku)',
                    examples: 'كَاتِبٌ – نَاصِرٌ – جَالِسٌ',
                    focusWord: 'كَاتِبٌ',
                    meaning: 'كَاتِبٌ = penulis / orang yang menulis'
                  },
                  {
                    wazan: 'مَفْعُولٌ',
                    label: 'Isim Maf’ul (Objek)',
                    examples: 'مَكْتُوبٌ – مَنْصُورٌ – مَجْلُوسٌ',
                    focusWord: 'مَكْتُوبٌ',
                    meaning: 'مَكْتُوبٌ = sesuatu yang ditulis / tertulis'
                  }
                ].map((item, idx) => (
                  <button
                    key={item.wazan}
                    onClick={() => {
                      soundFX.click();
                      setActiveLessonTab(idx);
                    }}
                    className={`p-3 rounded-2xl border-2 transition text-center ${
                      activeLessonTab === idx
                        ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-white border-orange-600 shadow-md scale-[1.02]'
                        : 'bg-white hover:bg-amber-100/70 text-slate-800 border-amber-200'
                    }`}
                  >
                    <div lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold">
                      {item.wazan}
                    </div>
                    <div dir="ltr" className={`text-[11px] sm:text-xs font-bold mt-0.5 ${activeLessonTab === idx ? 'text-amber-50' : 'text-slate-500'}`}>
                      {item.label}
                    </div>
                  </button>
                ))}
              </div>

              {/* Active Highlighted Pattern Card */}
              {(() => {
                const patterns = [
                  {
                    wazan: 'فَعَلَ',
                    examples: 'كَتَبَ – نَصَرَ – جَلَسَ',
                    meaning: 'كَتَبَ = telah menulis (kata kerja dasar 3 huruf asli).'
                  },
                  {
                    wazan: 'فَاعِلٌ',
                    examples: 'كَاتِبٌ – نَاصِرٌ – جَالِسٌ',
                    meaning: 'كَاتِبٌ = penulis / orang yang menulis (ditambah Alif setelah huruf pertama).'
                  },
                  {
                    wazan: 'مَفْعُولٌ',
                    examples: 'مَكْتُوبٌ – مَنْصُورٌ – مَجْلُوسٌ',
                    meaning: 'مَكْتُوبٌ = sesuatu yang ditulis / tertulis (diawali مَ dan ditambah و sebelum huruf akhir).'
                  }
                ];
                const cur = patterns[activeLessonTab];
                return (
                  <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border-2 border-teal-300 rounded-2xl p-4 text-center space-y-1.5">
                    <div lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold text-teal-950">
                      {cur.examples}
                    </div>
                    <div className="inline-block bg-white px-4 py-1.5 rounded-xl border border-teal-200 text-sm sm:text-base font-bold text-amber-900">
                      {cur.meaning}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Bottom CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                <BatbutAvatar size={38} />
                <span>Batbut sudah siap melompat! Ayo pilih level petualanganmu!</span>
              </div>
              <button
                onClick={() => {
                  soundFX.click();
                  setBatbutState('happy');
                  setBinguState('happy');
                  setScreen('levels');
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-white font-extrabold text-base shadow-lg border-b-4 border-orange-700 transition"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>LET&apos;S PLAY</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ====================================================================
          SCREEN 3: LEVEL SELECTION
      ==================================================================== */}
      {screen === 'levels' && (
        <main className="relative z-10 flex items-center justify-center h-[calc(100vh-64px)] px-4 pb-6">
          <div className="bg-amber-50/92 backdrop-blur-md border-4 border-amber-300 rounded-3xl max-w-4xl w-full max-h-full overflow-y-auto p-5 sm:p-7 shadow-2xl animate-pop space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Compass className="w-9 h-9 text-orange-500 shrink-0" />
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-amber-950">Pilih Pulau Petualangan</h2>
                  <p className="text-xs sm:text-sm text-slate-600">Selesaikan 10 pertanyaan di setiap pulau untuk membuka tantangan berikutnya!</p>
                </div>
              </div>
              <button
                onClick={() => {
                  soundFX.click();
                  setScreen('learn');
                }}
                className="self-start sm:self-center flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-100 hover:bg-teal-200 text-teal-900 font-bold text-xs sm:text-sm border border-teal-300"
              >
                <BookOpen className="w-4 h-4" />
                <span>Ulangi Materi</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {LEVELS_META.map((lvl) => {
                const isUnlocked = unlockedLevels.includes(lvl.id);
                const lvlBest = levelBestScores[lvl.id] || 0;
                return (
                  <div
                    key={lvl.id}
                    className={`relative rounded-3xl p-5 border-2 flex flex-col justify-between transition ${
                      isUnlocked
                        ? 'bg-white border-amber-300 shadow-lg hover:-translate-y-1'
                        : 'bg-slate-100/85 border-slate-300 opacity-80'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${lvl.badgeBg}`}>
                          LEVEL {lvl.id} • 10 SOAL
                        </span>
                        {isUnlocked ? (
                          <span className="p-1.5 rounded-full bg-emerald-100 text-emerald-700">
                            <Unlock className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="p-1.5 rounded-full bg-slate-200 text-slate-500">
                            <Lock className="w-4 h-4" />
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold text-slate-900">
                          {lvl.arabicTitle}
                        </h3>
                        <h4 className="text-sm font-extrabold text-amber-800">{lvl.englishTitle}</h4>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {lvl.indonesianDesc}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                        <span>Rekor Level:</span>
                        <span className="text-amber-600 font-extrabold">{lvlBest} pts</span>
                      </div>

                      <button
                        disabled={!isUnlocked}
                        onClick={() => startLevel(lvl.id, lvl.id === 1)}
                        className={`w-full py-3 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition ${
                          isUnlocked
                            ? `bg-gradient-to-r ${lvl.accent} text-white shadow-md hover:brightness-105 active:scale-95`
                            : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isUnlocked ? (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>Mulai Level {lvl.id}</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>Selesaikan Level {lvl.id - 1}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      )}

      {/* ====================================================================
          SCREEN 4 & 5: GAMEPLAY + FRIENDLY EDUCATIONAL FEEDBACK
      ==================================================================== */}
      {screen === 'gameplay' && (
        <main className="relative z-10 flex flex-col justify-between h-[calc(100vh-64px)] px-3 pb-3 md:px-6 pointer-events-none">
          {/* UPPER SECTION: HUD + COMPACT UPPER-MIDDLE QUESTION & OPTIONS PANEL */}
          <div className="max-w-4xl w-full mx-auto space-y-2 pointer-events-auto">
            {/* HUD BAR: Level, Progress, Lives, Timer, Score */}
            <div className="bg-amber-50/92 backdrop-blur-md border-2 border-amber-300 rounded-2xl px-3 py-2 sm:px-4 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Level Badge & Progress */}
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-xl bg-teal-600 text-white text-xs font-extrabold">
                    Level {currentLevel}
                  </span>
                  <div className="text-xs sm:text-sm font-bold text-slate-700">
                    Soal <span className="text-amber-700 font-extrabold">{questionIdx + 1}</span> / 10
                  </div>
                </div>

                {/* Lives (3 Hearts) */}
                <div className="flex items-center gap-1" aria-label={`Sisa nyawa: ${lives}`}>
                  {[1, 2, 3].map((h) => (
                    <Heart
                      key={h}
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 ${
                        h <= lives
                          ? 'text-rose-500 fill-rose-500 scale-100'
                          : 'text-slate-300 fill-slate-200 scale-75'
                      }`}
                    />
                  ))}
                </div>

                {/* 20s Countdown Timer */}
                <div
                  className={`flex items-center gap-1 px-2.5 py-0.5 rounded-xl font-extrabold text-xs sm:text-sm border ${
                    timeLeft <= 5
                      ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse'
                      : 'bg-sky-100 text-sky-800 border-sky-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{timeLeft}s</span>
                </div>

                {/* Current Score */}
                <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs sm:text-sm">
                  <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 fill-amber-500" />
                  <span>{score} pts</span>
                </div>
              </div>

              {/* Visual Progress Bar */}
            <div className="w-full h-1.5 bg-amber-200/80 rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500"
                style={{ width: `${((questionIdx + (feedback?.isCorrect ? 1 : 0)) / 10) * 100}%` }}
              />
            </div>

            {/* 10 Stepping-Stone Island Path Tracker + Golden Finish Flag */}
            <div className="flex items-center justify-between gap-1 pt-2 px-1" aria-label="Peta Pijakan Menuju Finish">
              {[...Array(11)].map((_, step) => {
                const isPassed = step < platformIdx;
                const isCurrent = step === platformIdx;
                const isFinish = step === 10;
                return (
                  <React.Fragment key={step}>
                    <div
                      className={`flex items-center justify-center rounded-full font-extrabold transition-all duration-300 ${
                        isFinish
                          ? 'w-7 h-7 text-xs bg-gradient-to-b from-yellow-300 to-amber-500 text-amber-950 border-2 border-amber-600 shadow'
                          : isCurrent
                          ? 'w-6 h-6 text-[11px] bg-yellow-300 text-amber-950 border-2 border-orange-500 scale-110 shadow'
                          : isPassed
                          ? 'w-5 h-5 text-[10px] bg-emerald-400 text-white border border-emerald-600'
                          : 'w-5 h-5 text-[10px] bg-white/90 text-slate-500 border border-amber-300'
                      }`}
                      title={isFinish ? 'Pulau Emas (Finish)' : `Pulau ${step}`}
                    >
                      {isFinish ? '🏁' : step === 0 ? '🦆' : step}
                    </div>
                    {step < 10 && (
                      <div
                        className={`flex-1 h-1 rounded-full transition-colors duration-300 ${
                          step < platformIdx ? 'bg-emerald-400' : 'bg-amber-200'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
            </div>

            {/* UPPER-MIDDLE QUESTION PANEL (Compact so Batbut & Bingu remain fully visible below!) */}
            <div className="bg-amber-50/92 backdrop-blur-md border-2 border-amber-300 rounded-3xl p-3.5 sm:p-4 shadow-xl">
              <div className="text-center mb-2.5">
                <span className="inline-block text-[11px] font-bold text-amber-800 bg-amber-200/75 px-2.5 py-0.5 rounded-full mb-1">
                  {LEVELS_META[currentLevel - 1]?.englishTitle}
                </span>
                <h2
                  lang="ar"
                  className="font-arabic text-xl sm:text-2xl md:text-[1.7rem] font-bold text-slate-900 leading-snug"
                >
                  {currentQuestion.question}
                </h2>
              </div>

              {/* 4 Multiple-Choice Answer Buttons */}
              <div className="grid grid-cols-2 gap-2" dir="rtl">
                {currentQuestion.options.map((opt, idx) => {
                  const letters = ['أ', 'ب', 'ج', 'د'];
                  const isChosen = selectedOption === idx;
                  const isAnswer = idx === currentQuestion.correctIndex;

                  let btnStyle =
                    'bg-amber-50/95 hover:bg-amber-100 border-amber-400/90 text-slate-950 shadow-sm';
                  if (feedback !== null) {
                    if (isAnswer) {
                      btnStyle =
                        'bg-emerald-500 border-emerald-700 text-white shadow-md scale-[1.01]';
                    } else if (isChosen && !isAnswer) {
                      btnStyle = 'bg-rose-500 border-rose-700 text-white opacity-95';
                    } else {
                      btnStyle = 'bg-white/75 border-slate-300 text-slate-600';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={feedback !== null || gameOverModal}
                      onClick={() => handleAnswerSelect(idx)}
                      dir="rtl"
                      className={`flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 font-bold transition active:scale-95 ${btnStyle}`}
                    >
                      <span
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-xs sm:text-sm font-extrabold shrink-0 ${
                          feedback !== null && isAnswer
                            ? 'bg-white text-emerald-700'
                            : feedback !== null && isChosen
                            ? 'bg-white text-rose-700'
                            : 'bg-amber-200/90 text-amber-950 border border-amber-300'
                        }`}
                      >
                        {letters[idx]}
                      </span>
                      <span
                        lang="ar"
                        dir="rtl"
                        className={`font-arabic text-lg sm:text-xl font-bold flex-1 text-center tracking-normal ${
                          feedback === null ? 'text-slate-950' : ''
                        }`}
                      >
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* LOWER SECTION: COMPACT FEEDBACK OR COMPANION HINT */}
          <div className="max-w-3xl w-full mx-auto pointer-events-auto">
            {feedback ? (
              <div
                className={`rounded-3xl p-3 sm:p-4 border-4 shadow-2xl animate-pop ${
                  feedback.isCorrect
                    ? 'bg-emerald-50/95 border-emerald-400'
                    : 'bg-rose-50/95 border-rose-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    {feedback.isCorrect ? (
                      <BatbutAvatar size={46} />
                    ) : (
                      <BinguAvatar size={46} />
                    )}
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        {feedback.isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                        <h3
                          lang="ar"
                          className={`font-arabic text-lg sm:text-xl font-bold leading-tight ${
                            feedback.isCorrect ? 'text-emerald-900' : 'text-rose-900'
                          }`}
                        >
                          {feedback.titleAr}
                        </h3>
                      </div>
                      <p
                        className={`text-xs font-extrabold ${
                          feedback.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {feedback.subtitleId}
                      </p>
                      <p className="text-xs text-slate-700 bg-white/85 px-2.5 py-1 rounded-xl border border-slate-200 leading-snug">
                        <strong className="text-teal-800">Penjelasan Bingu:</strong>{' '}
                        {feedback.explanation}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleNextStep}
                    className={`shrink-0 flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl font-extrabold text-sm text-white shadow-md transition active:scale-95 ${
                      feedback.isCorrect
                        ? 'bg-gradient-to-b from-emerald-400 to-teal-600 border-b-4 border-teal-800'
                        : 'bg-gradient-to-b from-amber-400 to-orange-500 border-b-4 border-orange-700'
                    }`}
                  >
                    <span>
                      {feedback.outOfLives
                        ? 'Lihat Hasil'
                        : questionIdx + 1 >= 10
                        ? 'Selesaikan Level'
                        : 'Lanjut'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 bg-amber-50/88 backdrop-blur-md border-2 border-amber-200 rounded-2xl px-3.5 py-1.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <BinguAvatar size={34} />
                  <p className="text-xs text-slate-700 font-medium">
                    <strong className="text-sky-800">Bingu:</strong> Perhatikan pola huruf{' '}
                    <span lang="ar" className="font-arabic font-bold text-amber-900">
                      ف – ع – ل
                    </span>{' '}
                    untuk membantu Batbut melompat ke Pulau Emas!
                  </p>
                </div>
                <span className="hidden sm:inline text-[11px] font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full shrink-0">
                  Bonus &le; 5d: +50
                </span>
              </div>
            )}
          </div>
        </main>
      )}

      {/* OUT OF LIVES RETRY MODAL */}
      {gameOverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm">
          <div className="bg-amber-50 border-4 border-rose-300 rounded-3xl max-w-md w-full p-6 text-center shadow-2xl animate-pop space-y-4">
            <div className="flex justify-center gap-3">
              <BatbutAvatar size={56} />
              <BinguAvatar size={56} />
            </div>
            <div>
              <h3 lang="ar" className="font-arabic text-2xl font-bold text-rose-800">
                لَا بَأْسَ! حَاوِلْ مَرَّةً أُخْرَى
              </h3>
              <h4 className="text-lg font-extrabold text-slate-800 mt-1">
                Nyawa Habis! Jangan Menyerah!
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Bingu dan Batbut siap menemanimu mengulang level ini sampai berhasil mencapai Pulau Emas!
              </p>
            </div>
            <div className="bg-white rounded-2xl p-3 border border-amber-200 flex justify-around text-sm">
              <div>
                <div className="text-xs text-slate-500">Skor Level</div>
                <div className="font-extrabold text-amber-600">{score} pts</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Benar</div>
                <div className="font-extrabold text-emerald-600">{correctCount} / 10</div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => startLevel(currentLevel, false)}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 text-white font-extrabold shadow-md border-b-4 border-orange-700"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Coba Lagi</span>
              </button>
              <button
                onClick={() => {
                  soundFX.click();
                  setGameOverModal(false);
                  setBinguState('explaining');
                  setScreen('learn');
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-teal-600 text-white font-bold shadow-md"
              >
                <BookOpen className="w-4 h-4" />
                <span>Pelajari Materi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SCREEN 6: LEVEL COMPLETION
      ==================================================================== */}
      {screen === 'levelComplete' && (
        <main className="relative z-10 flex items-center justify-center h-[calc(100vh-64px)] px-4 pb-6">
          <div className="bg-amber-50/95 backdrop-blur-md border-4 border-yellow-400 rounded-3xl max-w-xl w-full p-6 sm:p-7 text-center shadow-2xl animate-pop space-y-5">
            <div className="flex items-center justify-center gap-3">
              <BatbutAvatar size={64} />
              <div className="p-3 rounded-full bg-yellow-200 border-2 border-amber-400 shadow">
                <Trophy className="w-9 h-9 text-amber-600" />
              </div>
              <BinguAvatar size={64} />
            </div>

            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-1">
                Level {currentLevel} Selesai • Bonus +200 Poin!
              </span>
              <h2 lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold text-amber-950">
                مُمْتَازٌ! لَقَدْ أَكْمَلْتَ الْمَرْحَلَةَ!
              </h2>
              <p className="text-sm font-bold text-teal-800 mt-0.5">
                Luar biasa! Kamu telah menyelesaikan level ini!
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 bg-white rounded-2xl p-4 border-2 border-amber-200">
              <div>
                <div className="text-xs text-slate-500 font-semibold">Skor Level</div>
                <div className="text-lg sm:text-xl font-extrabold text-amber-600">{score}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Benar / Salah</div>
                <div className="text-lg sm:text-xl font-extrabold text-slate-800">
                  <span className="text-emerald-600">{correctCount}</span> /{' '}
                  <span className="text-rose-500">{incorrectCount}</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Akurasi</div>
                <div className="text-lg sm:text-xl font-extrabold text-sky-600">
                  {Math.round((correctCount / 10) * 100)}%
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {currentLevel < 3 ? (
                <button
                  onClick={() => startLevel(currentLevel + 1, false)}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 text-white font-extrabold text-base shadow-lg border-b-4 border-teal-800 transition hover:brightness-105"
                >
                  <span>Lanjut ke Level {currentLevel + 1}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    soundFX.finalVictory();
                    setBatbutState('excited');
                    setBinguState('celebrating');
                    setScreen('finalResults');
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 text-white font-extrabold text-base shadow-lg border-b-4 border-orange-700 transition hover:brightness-105"
                >
                  <Award className="w-5 h-5" />
                  <span>Lihat Hasil Akhir Petualangan</span>
                </button>
              )}

              <button
                onClick={() => {
                  soundFX.click();
                  setScreen('levels');
                }}
                className="py-3.5 px-5 rounded-2xl bg-amber-200/80 hover:bg-amber-200 text-amber-950 font-bold text-sm"
              >
                Pilih Level
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ====================================================================
          SCREEN 7: FINAL RESULTS & ACHIEVEMENT RANK
      ==================================================================== */}
      {screen === 'finalResults' && (() => {
        const totalAnswered = Math.max(answerHistory.length, 10);
        const totalCorrect = answerHistory.filter((a) => a.isCorrect).length;
        const totalWrong = answerHistory.filter((a) => !a.isCorrect).length;
        const pct = Math.round((totalCorrect / totalAnswered) * 100);
        const rank = getAchievementInfo(pct);

        return (
          <main className="relative z-10 flex items-center justify-center h-[calc(100vh-64px)] px-4 pb-6">
            <div className="bg-amber-50/95 backdrop-blur-md border-4 border-amber-300 rounded-3xl max-w-2xl w-full max-h-full overflow-y-auto p-6 sm:p-7 text-center shadow-2xl animate-pop space-y-5">
              <div className="flex items-center justify-center gap-4">
                <BatbutAvatar size={64} />
                <div className={`px-5 py-3 rounded-3xl bg-gradient-to-r ${rank.color} text-white shadow-lg`}>
                  <Award className="w-8 h-8 mx-auto mb-1" />
                  <div lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold">
                    {rank.arabic}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold tracking-wide uppercase">
                    {rank.english}
                  </div>
                </div>
                <BinguAvatar size={64} />
              </div>

              <p className="text-xs sm:text-sm text-slate-700 font-medium max-w-md mx-auto">
                {rank.desc}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-white rounded-2xl p-4 border-2 border-amber-200">
                <div>
                  <div className="text-xs text-slate-500">Total Skor</div>
                  <div className="text-xl font-extrabold text-amber-600">{totalAdventureScore}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Skor Terbaik</div>
                  <div className="text-xl font-extrabold text-purple-600">{bestScore}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Benar / Salah</div>
                  <div className="text-xl font-extrabold text-slate-800">
                    <span className="text-emerald-600">{totalCorrect}</span> /{' '}
                    <span className="text-rose-500">{totalWrong}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Persentase</div>
                  <div className="text-xl font-extrabold text-sky-600">{pct}%</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  onClick={() => startLevel(1, true)}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 text-white font-extrabold text-sm shadow-md border-b-4 border-orange-700"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Main Lagi</span>
                </button>

                <button
                  onClick={() => {
                    soundFX.click();
                    setScreen('review');
                  }}
                  className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-md border-b-4 border-teal-800"
                >
                  <Eye className="w-4 h-4" />
                  <span>Tinjau Jawaban</span>
                </button>

                <button
                  onClick={() => {
                    soundFX.click();
                    setBatbutState('idle');
                    setBinguState('idle');
                    setScreen('welcome');
                  }}
                  className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-amber-100 text-amber-900 font-bold text-sm border-2 border-amber-300"
                >
                  <Home className="w-4 h-4" />
                  <span>Ke Beranda</span>
                </button>
              </div>
            </div>
          </main>
        );
      })()}

      {/* ====================================================================
          REVIEW ANSWERS SCREEN
      ==================================================================== */}
      {screen === 'review' && (
        <main className="relative z-10 flex items-center justify-center h-[calc(100vh-64px)] px-4 pb-6">
          <div className="bg-amber-50/95 backdrop-blur-md border-4 border-amber-300 rounded-3xl max-w-3xl w-full max-h-full flex flex-col p-5 sm:p-6 shadow-2xl animate-pop">
            <div className="flex items-center justify-between border-b-2 border-amber-200 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <BinguAvatar size={44} />
                <div>
                  <h2 className="text-xl font-extrabold text-amber-950">Tinjauan Jawaban</h2>
                  <p className="text-xs text-slate-600">Pelajari kembali pembahasan dari Bingu</p>
                </div>
              </div>
              <button
                onClick={() => {
                  soundFX.click();
                  setScreen('finalResults');
                }}
                className="px-4 py-2 rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold text-xs sm:text-sm"
              >
                Kembali ke Hasil
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {answerHistory.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-8">
                  Belum ada riwayat jawaban pada sesi ini.
                </p>
              ) : (
                answerHistory.map((item, i) => (
                  <div
                    key={item.question.id}
                    className={`p-4 rounded-2xl border-2 space-y-1.5 ${
                      item.isCorrect
                        ? 'bg-emerald-50/90 border-emerald-300'
                        : 'bg-rose-50/90 border-rose-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-500">
                        Soal #{i + 1} (Level {item.question.level})
                      </span>
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          item.isCorrect
                            ? 'bg-emerald-200 text-emerald-900'
                            : 'bg-rose-200 text-rose-900'
                        }`}
                      >
                        {item.isCorrect ? 'Benar ✓' : item.isTimeout ? 'Waktu Habis' : 'Kurang Tepat'}
                      </span>
                    </div>
                    <div lang="ar" className="font-arabic text-xl font-bold text-slate-900">
                      {item.question.question}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-700">
                      Jawaban Benar:{' '}
                      <strong lang="ar" className="font-arabic text-base text-emerald-800">
                        {item.question.options[item.question.correctIndex]}
                      </strong>
                    </div>
                    <p className="text-xs text-slate-600 bg-white/80 p-2 rounded-xl border border-slate-200">
                      {item.question.explanation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}