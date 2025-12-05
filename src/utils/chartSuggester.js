export const suggestCharts = (columns, dataLength) => {
    const numerics = columns.filter(c => c.type === 'numeric');
    const categoricals = columns.filter(c => c.type === 'categorical');
    const dates = columns.filter(c => c.type === 'date');
    const texts = columns.filter(c => c.type === 'text');

    const suggestions = [];

    const addSuggestion = (type, title, description, cols, score, rationale, warnings = [], alternatives = []) => {
        suggestions.push({ type, title, description, columns: cols, score, rationale, warnings, alternatives });
    };

    // ---------------------------------------------------------
    // 3. Karşılaştırma Amaçlı Grafikler (Comparison)
    // ---------------------------------------------------------
    numerics.forEach(num => {
        categoricals.forEach(cat => {
            // 3.1. Bar (Çubuk) ve Sütun Grafikleri
            addSuggestion(
                'bar_chart',
                `${cat.name} Bazında ${num.name} Karşılaştırması`,
                `${cat.name} kategorileri arasındaki ${num.name} farklarını sütunlarla gösterir.`,
                [cat.name, num.name],
                2.5, // Varsayılan yüksek skor
                'Karşılaştırma → İnsan gözü uzunluk farklarını açıdan daha iyi kıyaslar. Kategorik karşılaştırma için varsayılan araçtır.',
                ['Eksenin sıfırdan başladığından emin olun.', 'Çok fazla kategori varsa etiketler okunmayabilir.'],
                cat.uniqueCount > 10 ? ['lollipop_chart'] : ['pie_chart']
            );

            // 3.2. Lollipop (Sopa) Grafiği
            if (cat.uniqueCount > 10) {
                addSuggestion(
                    'lollipop_chart',
                    `${cat.name} Bazında ${num.name} (Lollipop)`,
                    `Çok sayıda kategori (${cat.uniqueCount}) için daha az görsel yoğunlukla karşılaştırma sağlar.`,
                    [cat.name, num.name],
                    2.6, // Çok kategori varsa Bar'dan daha yüksek
                    'Karşılaştırma (Çok Kategori) → Bar grafiğine göre daha minimalisttir, veri-yoğun durumlarda karmaşayı önler.',
                    ['Bar grafiği kadar güçlü bir görsel etki yaratmayabilir.'],
                    ['bar_chart']
                );
            }

            // 7.2. Yığılmış Bar Grafiği (Stacked Bar Chart) - Kompozisyon/Karşılaştırma
            // İkinci bir kategorik değişken varsa
            const subCat = categoricals.find(c => c.name !== cat.name);
            if (subCat) {
                addSuggestion(
                    'stacked_bar_chart',
                    `${cat.name} ve ${subCat.name} Kırılımında ${num.name}`,
                    `${cat.name} içindeki ${subCat.name} bileşenlerinin oransal dağılımını gösterir.`,
                    [cat.name, subCat.name, num.name],
                    2.4,
                    'Kompozisyon/Karşılaştırma → Parçadan bütüne ilişkileri göstermek için pasta grafiğinden üstündür.',
                    ['Üstteki segmentlerin (tabanı değişken) karşılaştırılması zor olabilir.'],
                    ['bar_chart', 'heatmap']
                );
            }
        });
    });

    // 3.3. Radar (Örümcek) Grafiği
    // Birden fazla sayısal değişken ve az sayıda kategori (örn. 2-3 rakip ürün)
    if (numerics.length >= 3 && categoricals.length > 0) {
        const cat = categoricals[0];
        if (cat.uniqueCount <= 5) { // Sadece az sayıda öğe karşılaştırılıyorsa
            addSuggestion(
                'radar_chart',
                `${cat.name} Profili Karşılaştırması`,
                `${cat.name} kategorilerinin çok boyutlu (${numerics.length} değişken) performansını kıyaslar.`,
                [cat.name, ...numerics.map(n => n.name)],
                1.8,
                'Karşılaştırma (Çok Boyutlu) → Kompakt bir alanda profil kıyaslaması sağlar.',
                [
                    'Eksen sırası değişirse şekil ve yorum değişir.',
                    'İnsan gözü alanları kıyaslamakta zorlanır.',
                    '5\'ten fazla eksende okunabilirlik düşer.'
                ],
                ['parallel_coordinates', 'bar_chart']
            );
        }
    }

    // ---------------------------------------------------------
    // 4. Dağılım Analizi Amaçlı Grafikler (Distribution)
    // ---------------------------------------------------------
    numerics.forEach(num => {
        // 4.1. Histogram
        addSuggestion(
            'histogram',
            `${num.name} Dağılımı (Histogram)`,
            `${num.name} değişkeninin frekans dağılımını, yoğunlaşma bölgelerini ve simetrisini gösterir.`,
            [num.name],
            1.5,
            'Dağılım → Verinin yapısını (tek tepeli, çarpık vb.) anlamak için temel araçtır.',
            ['Sınıf aralığı (bin size) seçimi görünümü ve yorumu değiştirebilir.'],
            ['density_plot', 'boxplot', 'violin_plot']
        );

        // 4.2. Kutu Grafiği (Box Plot)
        addSuggestion(
            'boxplot',
            `${num.name} Özeti (Box Plot)`,
            `Medyan, çeyrekler ve aykırı değerlerle ${num.name} dağılımını özetler.`,
            [num.name],
            1.4,
            'Dağılım (Özet) → Aykırı değerlere karşı dirençlidir (robust). Gruplar arası kıyaslama için idealdir.',
            ['Dağılımın gerçek şeklini (örn. çift tepeli yapı) gizler.'],
            ['violin_plot', 'histogram']
        );

        // 4.3. Violin Grafiği (Violin Plot)
        addSuggestion(
            'violin_plot',
            `${num.name} Detaylı Dağılımı (Violin)`,
            `Hem yoğunluk eğrisini hem de özet istatistikleri göstererek dağılımın tam şeklini sunar.`,
            [num.name],
            1.4,
            'Dağılım (Detaylı) → Kutu grafiğinin "bilgi gizleme" sorununu çözer, bimodal yapıları gösterir.',
            ['İstatistiksel bilgisi olmayanlar için sezgisel olmayabilir.'],
            ['boxplot', 'histogram']
        );

        // Gruplandırılmış Dağılımlar
        categoricals.forEach(cat => {
            if (dataLength > cat.uniqueCount * 5) {
                addSuggestion(
                    'boxplot',
                    `${cat.name} Bazında ${num.name} Dağılımı`,
                    `${cat.name} gruplarının medyan ve yayılımlarını karşılaştırır.`,
                    [cat.name, num.name],
                    2.4,
                    'Dağılım (Gruplu) → Gruplar arası farkları ve aykırı değerleri net gösterir.',
                    ['Detaylı dağılım şeklini gizler.'],
                    ['violin_plot']
                );

                addSuggestion(
                    'violin_plot',
                    `${cat.name} Bazında ${num.name} Detayı`,
                    `${cat.name} gruplarının tam dağılım şekillerini karşılaştırır.`,
                    [cat.name, num.name],
                    2.3,
                    'Dağılım (Gruplu/Detaylı) → Grupların dağılım şekillerini (örn. hangi grupta yığılma var) kıyaslar.',
                    ['Okunması kutu grafiğine göre daha zordur.'],
                    ['boxplot']
                );
            }
        });
    });

    // ---------------------------------------------------------
    // 5. Zaman İçinde Değişim Amaçlı Grafikler (Time Series)
    // ---------------------------------------------------------
    numerics.forEach(num => {
        dates.forEach(date => {
            // 5.1. Çizgi Grafiği (Line Chart)
            addSuggestion(
                'line_chart',
                `${num.name} Trendi`,
                `${num.name} değerinin ${date.name} üzerindeki değişimini ve trendleri gösterir.`,
                [date.name, num.name],
                3.0, // Zaman serisi varsa en yüksek öncelik
                'Zaman Serisi → Trendleri ve mevsimselliği görmek için varsayılan araçtır.',
                ['Çok fazla çizgi varsa "Spaghetti" karmaşası oluşabilir.'],
                ['area_chart']
            );

            // 5.2. Alan Grafiği (Area Chart)
            addSuggestion(
                'area_chart',
                `${num.name} Hacim Değişimi`,
                `${num.name} değerinin zaman içindeki hacmini ve kümülatif etkisini vurgular.`,
                [date.name, num.name],
                2.5,
                'Zaman Serisi (Hacim) → Değişimin büyüklüğünü (magnitüd) vurgulamak için kullanılır.',
                ['Yığınlı alanlarda üstteki serilerin değişimi zor okunabilir.'],
                ['line_chart']
            );
        });
    });

    // ---------------------------------------------------------
    // 6. İlişki Analizi Amaçlı Grafikler (Relationship)
    // ---------------------------------------------------------
    for (let i = 0; i < numerics.length; i++) {
        for (let j = i + 1; j < numerics.length; j++) {
            const num1 = numerics[i];
            const num2 = numerics[j];

            // 6.1. Dağılım Grafiği (Scatter Plot)
            const warnings = [];
            if (dataLength > 1000) warnings.push('Overplotting Riski: Noktalar üst üste binerek yoğunluğu gizleyebilir.');

            addSuggestion(
                'scatter_plot',
                `${num1.name} vs ${num2.name} İlişkisi`,
                `İki değişken arasındaki ilişkinin yönünü, gücünü ve şeklini gösterir.`,
                [num1.name, num2.name],
                2.5,
                'İlişki → İki sayısal değişken arasındaki korelasyonu ve aykırı değerleri görmek için temel araçtır.',
                warnings,
                dataLength > 1000 ? ['density_plot_2d'] : ['bubble_chart']
            );

            // 6.2. Balon Grafiği (Bubble Chart)
            // 3. bir sayısal değişken varsa
            const num3 = numerics.find(n => n.name !== num1.name && n.name !== num2.name);
            if (num3) {
                addSuggestion(
                    'bubble_chart',
                    `${num1.name} vs ${num2.name} (Boyut: ${num3.name})`,
                    `Üçüncü bir boyutu (${num3.name}) daire alanı ile göstererek çok boyutlu analiz sağlar.`,
                    [num1.name, num2.name, num3.name],
                    2.4,
                    'İlişki (Çok Boyutlu) → Tek görselde 3 boyutu sunar, ancak algısal zorluklar içerebilir.',
                    ['İnsan gözü alanları kıyaslamakta zorlanır.', 'Bilişsel yük oluşturabilir.'],
                    ['scatter_plot']
                );
            }

            // 6.4. İki Değişkenli Yoğunluk Grafiği (2D Density Plot)
            if (dataLength > 1000) {
                addSuggestion(
                    'density_plot_2d',
                    `${num1.name} vs ${num2.name} Yoğunluğu`,
                    `Büyük veri setlerinde noktaların yoğunlaştığı bölgeleri gösterir.`,
                    [num1.name, num2.name],
                    2.4,
                    'İlişki (Büyük Veri) → Overplotting sorununu çözer, yoğunluk bölgelerini ortaya çıkarır.',
                    ['Bireysel aykırı değerleri gizleyebilir.'],
                    ['scatter_plot']
                );
            }
        }
    }

    // 6.3. Korelasyon Matrisi / Isı Haritası (Heatmap)
    if (numerics.length >= 3) {
        addSuggestion(
            'heatmap',
            `Korelasyon Matrisi`,
            `Tüm sayısal değişkenler arasındaki doğrusal ilişkileri renklerle özetler.`,
            numerics.map(n => n.name),
            2.2,
            'İlişki (Genel Bakış) → Çoklu doğrusallığı ve genel ilişki desenlerini hızla tarar.',
            ['Yalnızca doğrusal ilişkileri gösterir, eğrisel olanları kaçırabilir.'],
            ['pair_plot']
        );
    }

    // 7.4. Kategorik Isı Haritası (Real Heatmap)
    // 2 Kategorik + 1 Sayısal (veya 1 Tarih + 1 Kat + 1 Sayısal)
    const axisCols = [...categoricals, ...dates];
    if (axisCols.length >= 2 && numerics.length >= 1) {
        const rowCol = axisCols[0];
        const colCol = axisCols[1];
        const valCol = numerics[0];

        // Limit unique counts to keep it renderable
        if (rowCol.uniqueCount < 50 && colCol.uniqueCount < 50) {
            addSuggestion(
                'heatmap',
                `${rowCol.name} x ${colCol.name} Isı Haritası`,
                `${rowCol.name} ve ${colCol.name} kesişimindeki ${valCol.name} değerlerini renk yoğunluğu ile gösterir. (Örn: Yıl vs Şehir)`,
                [rowCol.name, colCol.name, valCol.name],
                2.7, // High score for rich data
                'Yoğunluk/Karşılaştırma → İki boyutlu matris üzerindeki desenleri harika gösterir (Real Heatmap).',
                ['Renk algısı yanıltıcı olabilir, lejant gereklidir.'],
                ['stacked_bar_chart']
            );
        }
    }

    // 8. Hiyerarşik Kümeleme (Dendrogram)
    // Çoklu Sayısal Değişken (Clustering) veya Kategorik Hiyerarşi
    if (numerics.length >= 2) {
        addSuggestion(
            'dendrogram',
            `Hiyerarşik Kümeleme (Dendrogram)`,
            `Veri noktaları arasındaki benzerlikleri ağaç yapısı üzerinde göstererek doğal kümeleri ortaya çıkarır.`,
            numerics.map(n => n.name).slice(0, 5),
            2.3,
            'Kümeleme → Gözlemlerin birbirine yakınlığını ve oluştuğu alt kümeleri detaylı inceler.',
            ['Büyük veri setlerinde karmaşıklaşabilir (İlk 100 kayıt gösterilir).'],
            ['scatter_plot', 'heatmap']
        );
    } else if (categoricals.length >= 2) {
        addSuggestion(
            'dendrogram',
            `Hiyerarşik Ağaç (Kategorik)`,
            `${categoricals[0].name} ve ${categoricals[1].name} arasındaki hiyerarşiyi gösterir.`,
            [categoricals[0].name, categoricals[1].name],
            1.8,
            'Hiyerarşi → Kategorik kırılımları ağaç dalı şeklinde görselleştirir.',
            [],
            ['sunburst', 'treemap']
        );
    }
    if (numerics.length > 2 && numerics.length <= 6) {
        addSuggestion(
            'pair_plot',
            `Dağılım Matrisi (Pair Plot)`,
            `Tüm ikili ilişkileri ve dağılımları tek bir matriste gösterir.`,
            numerics.map(n => n.name),
            2.0,
            'İlişki (Detaylı Tarama) → Korelasyon matrisinin detaylandırdığı ilişkileri görselleştirir.',
            ['Değişken sayısı arttıkça grafik karmaşıklaşır.'],
            ['heatmap']
        );
    }

    // ---------------------------------------------------------
    // 7. Kompozisyon Analizi Amaçlı Grafikler (Composition)
    // ---------------------------------------------------------
    categoricals.forEach(cat => {
        // 7.1. Pasta ve Halka Grafikleri (Pie & Donut)
        if (cat.uniqueCount <= 5) {
            addSuggestion(
                'pie_chart',
                `${cat.name} Dağılımı (Pasta)`,
                `Bütünün parçalarını oransal olarak gösterir.`,
                [cat.name],
                0.5, // Düşük skor (Raporda eleştiriliyor)
                'Kompozisyon → Sadece az sayıda (2-3) ve belirgin farkı olan kategoriler için kullanılmalıdır.',
                ['İnsan gözü açıları ve alanları kıyaslamakta zorlanır.', 'Analitik kesinlik için Bar grafik tercih edilmelidir.'],
                ['bar_chart', 'stacked_bar_chart']
            );

            addSuggestion(
                'donut_chart',
                `${cat.name} Dağılımı (Halka)`,
                `Ortası boşaltılmış pasta grafiği.`,
                [cat.name],
                0.5,
                'Kompozisyon → Pasta grafiği ile aynı algısal sorunları taşır.',
                ['Açı ve alan kıyaslaması zordur.'],
                ['bar_chart']
            );
        }
    });

    // 7.3. Hiyerarşik Kompozisyon (Treemap & Sunburst)
    if (categoricals.length >= 2 && numerics.length >= 1) {
        const cat1 = categoricals[0];
        const cat2 = categoricals[1];
        const num = numerics[0];

        addSuggestion(
            'treemap',
            `${num.name} Hiyerarşisi (Treemap)`,
            `${cat1.name} ve ${cat2.name} hiyerarşisindeki ${num.name} büyüklüklerini iç içe dikdörtgenlerle gösterir.`,
            [cat1.name, cat2.name, num.name],
            2.0,
            'Hiyerarşi → Öğelerin göreli boyutlarını karşılaştırmak için Güneş Patlaması\'ndan daha uygundur.',
            ['Derin hiyerarşilerde etiketleme zorlaşabilir.'],
            ['sunburst']
        );

        addSuggestion(
            'sunburst',
            `${num.name} Güneş Patlaması`,
            `Hiyerarşik yapıyı ve seviyeleri iç içe halkalarla gösterir.`,
            [cat1.name, cat2.name, num.name],
            1.9,
            'Hiyerarşi (Yapısal) → Hiyerarşik yapıyı ve alt-üst ilişkisini Treemap\'ten daha net gösterir.',
            ['Dilim boyutlarını kıyaslamak zordur.'],
            ['treemap']
        );

        // Dendrogram (Kavramsal öneri)
        addSuggestion(
            'dendrogram',
            `${cat1.name} Ağacı (Dendrogram)`,
            `${cat1.name} içindeki hiyerarşik kümeleme yapısını gösterir.`,
            [cat1.name, cat2.name],
            1.7,
            'Hiyerarşi (İlişkisel) → Hiyerarşik ilişkileri ve mesafeleri ağaç yapısında sunar.',
            ['Kümeleme metriği (uzaklık) önemlidir.'],
            ['treemap']
        );
    }

    // ---------------------------------------------------------
    // 8. Metin Verisi Görselleştirme
    // ---------------------------------------------------------
    if (texts.length > 0 || categoricals.some(c => c.uniqueCount > 20)) {
        const textCol = texts.length > 0 ? texts[0] : categoricals.find(c => c.uniqueCount > 20);
        if (textCol) {
            addSuggestion(
                'wordcloud',
                `${textCol.name} Kelime Bulutu`,
                `Metindeki kelimelerin frekansını boyut ile görselleştirir.`,
                [textCol.name],
                1.2,
                'Metin Özeti → Hızlı ve sezgisel bir özet sunar, ancak analitik kesinlikten yoksundur.',
                ['Uzun kelimeler daha önemliymiş gibi algılanabilir.', 'Nicel karşılaştırma için uygun değildir.'],
                ['bar_chart']
            );
        }
    }

    // ---------------------------------------------------------
    // Ek: Parallel Coordinates (Yüksek Boyutlu Veri)
    // ---------------------------------------------------------
    if (numerics.length >= 4) {
        addSuggestion(
            'parallel_coordinates',
            `Paralel Koordinatlar`,
            `Yüksek boyutlu (${numerics.length} değişken) verideki desenleri ve kümeleri gösterir.`,
            numerics.map(n => n.name),
            2.0,
            'Çok Boyutlu Analiz → Çok sayıda değişkeni aynı anda incelemek için kullanılır.',
            ['Veri yoğunsa "Spaghetti" görünümü oluşabilir.', 'Eksenlerin ölçeklenmesi (normalizasyon) şarttır.'],
            ['radar_chart']
        );
    }

    return suggestions.sort((a, b) => {
        // Move Heatmap to the end
        if (a.type === 'heatmap' && b.type !== 'heatmap') return 1;
        if (a.type !== 'heatmap' && b.type === 'heatmap') return -1;

        return b.score - a.score;
    });
};
