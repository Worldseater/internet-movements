(() => {
const panels=[
['Создаём и дорабатываем сайты','Соберём сайт с нуля или разберёмся, что мешает посетителям действующего сайта оставить заявку.','Обсудить сайт'],
['Помогаем найти вас в поиске','Изучим, как клиенты ищут ваши услуги, и доработаем страницы под эти запросы.','Обсудить продвижение'],
['Автоматизируем обработку заявок','Настроим Telegram-бота, который ответит на частые вопросы, примет заявку и передаст её команде.','Обсудить бота']];
const picker=document.querySelector('.service-picker');
const buttons=[...picker.querySelectorAll('button')];
buttons.forEach((button,i)=>button.onclick=()=>{
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 ['h2','article p','article a span'].forEach((sel,k)=>picker.querySelector(sel).textContent=panels[i][k]);
});
})();