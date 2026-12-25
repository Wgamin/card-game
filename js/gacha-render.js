// RENDER
    // =========================================

    function renderAll() {
        renderSelects();
        renderDeckList();
        renderDeckStatus();
        renderCardList();
    }

    initializeData();
    renderAll();
    MemeStorage.setBalance(MemeStorage.getBalance());
