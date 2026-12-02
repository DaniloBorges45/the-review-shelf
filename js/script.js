// =========================================
// CONEXÃO COM SUPABASE
// =========================================

const SUPABASE_URL = "https://fjjgfriqkkhpsheyxukj.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_laaM3bmO7OWqLba7dlIazQ_p-jx3Ou8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

/* =========================================
   BANCO DE DADOS INICIAL DOS LIVROS
========================================= */
const books = [
    {
        id: "bela-e-a-fera",
        title: "A Bela e a Fera",
        author: "Gabrielle-Suzanne de Villeneuve",
        genre: "Fantasia",
        cover: "cover-fairy",
        coverTitle: "A Bela e a Fera",
        synopsis: "Bela é a filha caçula de um comerciante que passa por dificuldades financeiras, até que uma oportunidade aparece e parte em uma viagem a trabalho. Ao perguntar às filhas o que desejavam de presente quando retornasse, Bela pede uma simples rosa. Durante a jornada, o comerciante se abriga em um castelo e, ao colher uma rosa, desperta a ira de seu dono: uma fera. A partir desse encontro, Bela passa a conhecer o castelo e seu misterioso habitante, descobrindo que as aparências podem esconder sentimentos inesperados.",
        reviews: [
            { name: "Gabriel Alves", rating: 4, text: "Bela e a Fera fez parte da minha infância, até hoje esse é o meu favorito de todos." },
            { name: "Marina Costa", rating: 5, text: "Uma história delicada sobre empatia e olhar além das aparências." }
        ]
    },
    {
        id: "harry-potter",
        title: "Harry Potter e o Prisioneiro de Azkaban",
        author: "J. K. Rowling",
        genre: "Fantasia",
        cover: "cover-potter",
        coverTitle: "Harry Potter",
        synopsis: "No terceiro ano em Hogwarts, Harry descobre que Sirius Black fugiu da prisão de Azkaban e parece estar ligado ao passado de sua família. Enquanto novos mistérios surgem, Harry e seus amigos aprendem mais sobre lealdade, amizade e acontecimentos que mudam a forma como ele compreende sua própria história.",
        reviews: [
            { name: "Lucas Martins", rating: 5, text: "Meu volume favorito da série. O mistério é muito bem construído." },
            { name: "Ana Ribeiro", rating: 4, text: "Tem personagens interessantes e uma atmosfera envolvente." }
        ]
    },
    {
        id: "pequeno-principe",
        title: "O Pequeno Príncipe",
        author: "Antoine de Saint-Exupéry",
        genre: "Fantasia",
        cover: "cover-prince",
        coverTitle: "O Pequeno Príncipe",
        synopsis: "Após uma pane em seu avião, um piloto conhece um pequeno príncipe vindo de outro planeta. Nas conversas entre os dois, surgem reflexões sobre amizade, responsabilidade, afeto e a maneira como os adultos enxergam o mundo. Uma narrativa breve que convida leitores de diferentes idades a olhar a vida por outra perspectiva.",
        reviews: [
            { name: "Beatriz Lima", rating: 5, text: "Um livro que ganha novos significados a cada releitura." }
        ]
    },
    {
        id: "it-a-coisa",
        title: "IT — A Coisa",
        author: "Stephen King",
        genre: "Terror",
        cover: "cover-horror",
        coverTitle: "IT — A Coisa",
        synopsis: "Em uma cidade marcada por acontecimentos inquietantes, um grupo de amigos enfrenta uma presença ameaçadora que parece assumir diferentes formas. Anos depois, acontecimentos do passado voltam a aproximá-los, obrigando cada um a encarar lembranças e medos que acreditavam ter deixado para trás.",
        reviews: [
            { name: "Rafael Souza", rating: 4, text: "Uma história longa e cheia de suspense, com personagens marcantes." }
        ]
    }
];

/* ELEMENTOS HTML */
const homePage = document.getElementById("homePage");
const detailPage = document.getElementById("detailPage");
const authPage = document.getElementById("authPage");
const reviewsModal = document.getElementById("reviewsModal");
const bookGrid = document.getElementById("bookGrid");
const emptyState = document.getElementById("emptyState");
const notice = document.getElementById("notice");

/* FORMULÁRIOS DE AUTENTICAÇÃO */
const formLogin = document.getElementById('form-login');
const formRegister = document.getElementById('form-register');
const formForgot = document.getElementById('form-forgot');
const formUpdatePassword = document.getElementById('form-update-password');
const profilePage = document.getElementById('profilePage');

/* BOTÕES DA CONTA */
const accountTopButton = document.getElementById('accountTopButton');
const logoutTopButton = document.getElementById('logoutTopButton');

let currentBook = null;
let currentUserId = null;
let selectedRating = 0;
let noticeTimer;

/* SISTEMA DE ESTRELAS E MÉDIA */
function stars(value) {
    const rounded = Math.round(value);
    return "★".repeat(rounded) + "☆".repeat(5 - rounded);
}

function average(book) {
    if (!book.reviews.length) return 0;
    return book.reviews.reduce((sum, r) => sum + r.rating, 0) / book.reviews.length;
}

/* NAVEGAÇÃO ENTRE PÁGINAS */
function showPage(page) {
    homePage.classList.toggle("active", page === "home");
    detailPage.classList.toggle("active", page === "detail");
    authPage.classList.toggle("active", page === "auth");
    profilePage.classList.toggle("active", page === "profile");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* FORMULÁRIOS DE AUTENTICAÇÃO (MUDANÇA DE TELAS) */
function showAuthForm(type) {
    showPage("auth");
    formLogin.classList.add('hidden');
    formRegister.classList.add('hidden');
    formForgot.classList.add('hidden');
    formUpdatePassword.classList.add('hidden');

    if (type === 'login') formLogin.classList.remove('hidden');
    if (type === 'register') formRegister.classList.remove('hidden');
    if (type === 'forgot') formForgot.classList.remove('hidden');
}

/* ATUALIZAR CABEÇALHO CONFORME LOGIN */
function updateAuthUI(session) {
    const isLoggedIn = !!session;

    document.getElementById('loginTopButton')
        .classList.toggle('hidden', isLoggedIn);

    document.getElementById('registerTopButton')
        .classList.toggle('hidden', isLoggedIn);

    accountTopButton.classList.toggle('hidden', !isLoggedIn);
    logoutTopButton.classList.toggle('hidden', !isLoggedIn);
}

/* ATUALIZAR INFORMAÇÕES DO PERFIL */
async function updateProfile() {

    const { data: { user }, error } = await supabaseClient.auth.getUser();

    if (error || !user) {
        showNotice("Não foi possível carregar os dados da conta.");
        return;
    }

    document.getElementById('profileName').textContent =
        user.user_metadata.full_name || "Usuário";

    document.getElementById('profileEmail').textContent =
        user.email;

}

/* CARREGAR AVALIAÇÕES DO SUPABASE */
async function loadSupabaseReviews() {

    const { data, error } = await supabaseClient
        .from('reviews')
        .select('*');

    if (error) {
        console.error("Erro ao carregar avaliações:", error);
        showNotice("Não foi possível carregar as avaliações.");
        return;
    }

    data.forEach(review => {

        const book = books.find(b => b.id === review.book_id);

        if (!book) return;

        book.reviews.push({
            id: review.id,
            user_id: review.user_id,
            name: review.reviewer_name,
            rating: Number(review.rating),
            text: review.review_text
        });

    });

}

/* SALVAR AVALIAÇÃO NO SUPABASE */
async function saveSupabaseReview(book, name, rating, text) {

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        showNotice("Você precisa entrar na sua conta para avaliar um livro.");
        return false;
    }

    const { data, error } = await supabaseClient
        .from('reviews')
        .insert({
            user_id: user.id,
            book_id: book.id,
            book_title: book.title,
            reviewer_name: name,
            rating: rating,
            review_text: text
        })
        .select()
        .single();

    if (error) {
        console.error("Erro ao salvar avaliação:", error);
        showNotice("Não foi possível salvar sua avaliação.");
        return false;
    }

    return {
        id: data.id,
        user_id: data.user_id,
        name: data.reviewer_name,
        rating: Number(data.rating),
        text: data.review_text
    };
    }

/* EDITAR AVALIAÇÃO NO SUPABASE */
async function editReview(review) {
    const newRating = prompt("Informe a nova nota (1 a 5):", review.rating);

    if (newRating === null) return;

    const rating = Number(newRating);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        showNotice("Informe uma nota inteira de 1 a 5.");
        return;
    }

    const newText = prompt("Digite o novo comentário:", review.text);

    if (newText === null) return;

    if (!newText.trim()) {
        showNotice("O comentário não pode ficar vazio.");
        return;
    }

    const { error } = await supabaseClient
        .from('reviews')
        .update({
            rating: rating,
            review_text: newText.trim()
        })
        .eq('id', review.id)
        .eq('user_id', currentUserId);

    if (error) {
        console.error("Erro ao editar avaliação:", error);
        showNotice("Não foi possível atualizar sua avaliação.");
        return;
    }

    review.rating = rating;
    review.text = newText.trim();

    renderReviews();
    updateBookRating();

    showNotice("Avaliação atualizada com sucesso!");
}

/* EXCLUIR AVALIAÇÃO DO SUPABASE */
async function deleteReview(review) {

    if (!confirm("Tem certeza de que deseja excluir esta avaliação?")) {
        return;
    }

    const { error } = await supabaseClient
        .from('reviews')
        .delete()
        .eq('id', review.id)
        .eq('user_id', currentUserId);

    if (error) {
        console.error("Erro ao excluir avaliação:", error);
        showNotice("Não foi possível excluir sua avaliação.");
        return;
    }

    currentBook.reviews = currentBook.reviews.filter(
        r => r.id !== review.id
    );

    renderReviews();
    updateBookRating();

    showNotice("Avaliação excluída com sucesso!");
}

/* SALVAR NOVO NOME DO PERFIL */
async function saveProfileName() {

    const newName = document.getElementById('editProfileName').value.trim();

    if (!newName) {
        showNotice("Digite um nome válido.");
        return;
    }

    const { error } = await supabaseClient.auth.updateUser({
        data: {
            full_name: newName
        }
    });

    if (error) {
        showNotice("Erro ao atualizar nome: " + error.message);
        return;
    }

    document.getElementById('profileName').textContent = newName;
    document.getElementById('editProfileName').value = newName;

    showNotice("Nome atualizado com sucesso!");
}

supabaseClient.auth.onAuthStateChange((event, session) => {

    currentUserId = session?.user?.id || null;

    updateAuthUI(session);

    if (event === 'PASSWORD_RECOVERY') {
        showPage('auth');

        formLogin.classList.add('hidden');
        formRegister.classList.add('hidden');
        formForgot.classList.add('hidden');

        formUpdatePassword.classList.remove('hidden');
    }
});

supabaseClient.auth.getSession().then(({ data: { session } }) => {

    currentUserId = session?.user?.id || null;

    updateAuthUI(session);

    if (session) {
        showPage('home');
    } else {
        showPage('auth');
    }
});

/* RENDERIZAR LIVROS */
function renderBooks(filter = "Todos") {
    const visibleBooks = books.filter(b => filter === "Todos" || b.genre === filter);
    bookGrid.innerHTML = "";
    emptyState.classList.toggle("hidden", visibleBooks.length > 0);

    visibleBooks.forEach(book => {
        const card = document.createElement("article");
        card.className = "book-card";

        card.innerHTML = `
            <div class="book-cover ${book.cover}">
                <span class="cover-kicker">${book.genre}</span>
                <span class="cover-title">${book.coverTitle}</span>
                <span class="cover-author">${book.author}</span>
            </div>
            <h2>${book.title}</h2>
            <p>${book.author}</p>
            <div class="card-rating">
                ${stars(average(book))}
                <span>${average(book).toFixed(1)} (${book.reviews.length})</span>
            </div>
        `;

        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.addEventListener("click", () => openBook(book.id));
        card.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openBook(book.id);
            }
        });

        bookGrid.appendChild(card);
    });
}

/* ABRIR LIVRO */
function openBook(id) {
    currentBook = books.find(b => b.id === id);
    if (!currentBook) return;

    const cover = document.getElementById("detailCover");
    cover.className = `book-cover large-cover ${currentBook.cover}`;
    cover.innerHTML = `
        <span class="cover-kicker">${currentBook.genre}</span>
        <span class="cover-title">${currentBook.coverTitle}</span>
        <span class="cover-author">${currentBook.author}</span>
    `;

    document.getElementById("detailBookTitle").textContent = currentBook.title;
    document.getElementById("detailAuthor").textContent = currentBook.author;
    document.getElementById("detailSynopsis").textContent = currentBook.synopsis;

    updateBookRating();
    showPage("detail");
}

function updateBookRating() {
    const avg = average(currentBook);
    document.getElementById("detailAverage").textContent = avg ? avg.toFixed(1) : "—";
    document.getElementById("detailStars").textContent = avg ? stars(avg) : "☆☆☆☆☆";
    document.getElementById("detailCount").textContent = `(${currentBook.reviews.length} avaliações)`;

    renderBooks(document.querySelector(".filter.active")?.dataset.filter || "Todos");
}

/* MODAL DE AVALIAÇÕES */
function renderReviews() {
    const list = document.getElementById("reviewsList");
    list.innerHTML = "";

    if (!currentBook.reviews.length) {
        list.innerHTML = `<p class="muted">Este livro ainda não recebeu avaliações. Seja o primeiro a comentar!</p>`;
        return;
    }

    currentBook.reviews.forEach(review => {
        const item = document.createElement("article");
        item.className = "review-item";

        const avatar = document.createElement("div");
        avatar.className = "avatar";
        avatar.textContent = review.name.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join("");

        const content = document.createElement("div");
        const meta = document.createElement("div");
        meta.className = "review-meta";

        const name = document.createElement("strong");
        name.textContent = review.name;

        const rating = document.createElement("span");
        rating.className = "stars";
        rating.textContent = stars(review.rating);

        meta.append(name, rating);
        const paragraph = document.createElement("p");
        paragraph.textContent = review.text;

        content.append(meta, paragraph);

        item.append(avatar, content);

        // Botões de edição e exclusão para o autor da avaliação
        if (review.id && review.user_id === currentUserId) {
            const actions = document.createElement("div");
            actions.className = "review-actions";

            const editButton = document.createElement("button");
            editButton.textContent = "Editar";
            editButton.className = "btn-edit";
            editButton.addEventListener("click", () => editReview(review));

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Excluir";
            deleteButton.className = "btn-delete";
            deleteButton.addEventListener("click", () => deleteReview(review));

            actions.append(editButton, deleteButton);
            item.appendChild(actions);
        }

        list.appendChild(item);
    });
}

function openReviews() {
    if (!currentBook) return;
    renderReviews();
    reviewsModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function closeReviews() {
    reviewsModal.classList.add("hidden");
    document.body.style.overflow = "";
}

function showNotice(message) {
    notice.textContent = message;
    notice.classList.remove("hidden");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.classList.add("hidden"), 4200);
}

/* EVENTOS DE NAVEGAÇÃO */
document.getElementById("homeButton").addEventListener("click", () => showPage("home"));
document.getElementById("brandHome").addEventListener("click", (e) => { e.preventDefault(); showPage("home"); });
document.getElementById("backToShelf").addEventListener("click", () => showPage("home"));

document.getElementById("loginTopButton").addEventListener("click", () => showAuthForm('login'));
document.getElementById("registerTopButton").addEventListener("click", () => showAuthForm('register'));
logoutTopButton.addEventListener('click', async () => {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        showNotice("Erro ao sair: " + error.message);
        return;
    }

    showNotice("Você saiu da sua conta.");
    showPage('home');

});

accountTopButton.addEventListener('click', async () => {
    await updateProfile();
    showPage('profile');
});

document.getElementById('saveProfileName')
    .addEventListener('click', saveProfileName);
document.getElementById("link-register").addEventListener("click", (e) => { e.preventDefault(); showAuthForm('register'); });
document.getElementById("link-forgot-password").addEventListener("click", (e) => { e.preventDefault(); showAuthForm('forgot'); });

document.querySelectorAll(".link-back-login").forEach(link => {
    link.addEventListener("click", (e) => { e.preventDefault(); showAuthForm('login'); });
});

/* FILTROS */
document.querySelectorAll(".filter").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelector(".filter.active")?.classList.remove("active");
        btn.classList.add("active");
        renderBooks(btn.dataset.filter);
    });
});

/* MANIPULAÇÃO DE AVALIAÇÕES */
document.getElementById("openReviews").addEventListener("click", openReviews);
document.getElementById("writeReview").addEventListener("click", () => {
    openReviews();
    document.getElementById("reviewName").focus();
});
document.getElementById("closeReviews").addEventListener("click", closeReviews);
reviewsModal.addEventListener("click", e => { if (e.target.dataset.close) closeReviews(); });

document.addEventListener("keydown", e => { if (e.key === "Escape") closeReviews(); });

document.getElementById("ratingPicker").addEventListener("click", e => {
    const btn = e.target.closest("button[data-rating]");
    if (!btn) return;
    selectedRating = Number(btn.dataset.rating);
    document.querySelectorAll("#ratingPicker button").forEach(star => {
        star.textContent = Number(star.dataset.rating) <= selectedRating ? "★" : "☆";
    });
});

document.getElementById("reviewForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!currentBook) return;

    const name = document.getElementById("reviewName").value.trim();
    const text = document.getElementById("reviewText").value.trim();

    if (!selectedRating) {
        showNotice("Escolha uma nota de 1 a 5 estrelas.");
        return;
    }

    const savedReview = await saveSupabaseReview(
        currentBook,
        name,
        selectedRating,
        text
    );

    if (!savedReview) return;

    currentBook.reviews.unshift(savedReview);

    e.target.reset();
    selectedRating = 0;
    document.querySelectorAll("#ratingPicker button").forEach(star => star.textContent = "☆");

    renderReviews();
    updateBookRating();
    showNotice("Avaliação publicada com sucesso!");
    });

/* SUBMISSÃO DOS FORMULÁRIOS DE AUTENTICAÇÃO */
formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });
    
    if (error) {
        showNotice("Erro ao entrar: " + error.message);
        return;
    }
    showNotice("Login realizado com sucesso!");
    formLogin.reset();
    showPage("home");
});


formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;

    if (password !== confirmPassword) {
        showNotice("As senhas não coincidem. Tente novamente.");
        return;
    }

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                full_name: name
            }
        }
    });

    if (error) {
        showNotice("Erro ao cadastrar: " + error.message);
        return;
    }

    if (data.session) {
        showNotice("Conta criada com sucesso!");
        formRegister.reset();
        showPage("home");
    } else {
        showNotice("Cadastro realizado! Verifique seu e-mail para confirmar a conta.");
        formRegister.reset();
        showAuthForm('login');
    }
});



formForgot.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('forgot-email').value;

    const { error } = await supabaseClient.auth.resetPasswordForEmail(
        email,
        {
            redirectTo: window.location.origin + window.location.pathname
        }
    );

    if (error) {
        showNotice("Erro ao solicitar recuperação: " + error.message);
        return;
    }

    showNotice("Se o e-mail estiver cadastrado, você receberá as instruções para recuperar sua senha.");

    formForgot.reset();
    showAuthForm('login');
});

formUpdatePassword.addEventListener('submit', async (e) => {
    e.preventDefault();

    const password = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-new-password').value;

    if (password !== confirmPassword) {
        showNotice("As senhas não coincidem. Tente novamente.");
        return;
    }

    const { error } = await supabaseClient.auth.updateUser({
        password: password
    });

    if (error) {
        showNotice("Erro ao redefinir senha: " + error.message);
        return;
    }

    formUpdatePassword.reset();
    showNotice("Senha alterada com sucesso! Faça login com sua nova senha.");
    showAuthForm('login');
});


/* CARREGAR AVALIAÇÕES LOCAIS */
function loadLocalReviews() {
    try {
        const saved = JSON.parse(localStorage.getItem("trs-reviews") || "[]");
        saved.forEach(sb => {
            const book = books.find(b => b.id === sb.id);
            if (book && Array.isArray(sb.reviews)) book.reviews = sb.reviews;
        });
    } catch (e) {}
}

function togglePassword(inputId, icon) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

/* INICIALIZAÇÃO */
async function initializeApp() {

    await loadSupabaseReviews();

    renderBooks();

}

initializeApp();
