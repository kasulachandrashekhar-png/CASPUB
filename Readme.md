# विद्यार्थी मूल्याङ्कन अभिलेख प्रणाली (कक्षा १-५)

यो एक खुला-स्रोत (Open-Source) र PWA समर्थित निरन्तर विद्यार्थी मूल्याङ्कन प्रणाली (CAS) हो। कुनै पनि विद्यालयले यसलाई नि:शुल्क **Fork** गरी आफ्नै Firebase र Vercel बाट चलाउन सक्छन्।

**Developed & Maintained by:** Chandra Shekhar Kasula  
**WhatsApp Support:** +977 9705058885

---

## 🚀 कसरी सेटअप गर्ने? (Step-by-Step)

### १. GitHub मा Fork गर्नुहोस्
- यो रिपोजिटरीको माथि दायाँपट्टि रहेको **Fork** बटनमा क्लिक गरी आफ्नो GitHub एकाउन्टमा कपी गर्नुहोस्।

### २. Firebase प्रोजेक्ट बनाउनुहोस्
1. [Firebase Console](https://console.firebase.google.com/) मा गएर नयाँ प्रोजेक्ट बनाउनुहोस्।
2. **Authentication → Sign-in method** मा गएर **Google** लाई Enable गर्नुहोस्।
3. **Firestore Database** बनाउनुहोस् र **Rules** ट्याबमा यस रिपोजिटरीको `firestore.rules` को कोड कपि-पेस्ट गरी Publish गर्नुहोस्।
4. **Project Settings → Your apps (Web)** बाट `apiKey`, `authDomain`, `projectId` आदि कपी गर्नुहोस्।

### ३. Vercel मा Deploy गर्नुहोस्
1. [Vercel](https://vercel.com/) मा लगइन गरी आफ्नो Fork गरिएको GitHub रिपोजिटरी Import गर्नुहोस्।
2. **Environment Variables** मा `.env.example` मा दिइएका सबै Variables (`VITE_FIREBASE_API_KEY`, आदि) राख्नुहोस्।
3. **Deploy** मा क्लिक गर्नुहोस्।
4. Deploy भएपछि Vercel ले दिएको डोमेन (जस्तै: `your-school.vercel.app`) लाई Firebase को **Authentication → Settings → Authorized domains** मा थप्नुहोस्।

### ४. पहिलो लगइन
- वेबसाइट खोलेर **Google बाट लगइन गर्नुहोस्**।
- खाली डाटाबेसमा पहिलो पटक लगइन गर्ने व्यक्ति स्वतः **Primary Admin** बन्नेछन्।
