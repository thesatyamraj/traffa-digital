let currentDate = new Date();
let selectedDate = null;
let selectedTimeSlot = null;
let currentStep = 1;

const TIME_SLOTS_CONFIG = { startHour: 9, endHour: 18, slotsPerHour: 3, slotDuration: 20 };
const BOOKED_SLOTS = {};
const BACKEND_API = "http://localhost:3001";

document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    initializeCalendar();
    initializeEventListeners();
    updateProgressSteps();
  }, 100);
});

function initializeCalendar() {
  const calendar = document.getElementById('calendar');
  const currentMonthElement = document.getElementById('currentMonth');
  const monthNames = [ 'January', 'February', 'March', 'April','May','June','July','August','September','October','November','December' ];
  currentMonthElement.textContent = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  generateCalendarDays();
}

function generateCalendarDays() {
  const calendar = document.getElementById('calendar');
  calendar.innerHTML = '';
  const dayHeaders = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  dayHeaders.forEach(day=>{
    const dayHeader=document.createElement('div');
    dayHeader.className='calendar-day-header'; dayHeader.textContent=day;
    calendar.appendChild(dayHeader);
  });
  const firstDay=new Date(currentDate.getFullYear(),currentDate.getMonth(),1);
  const lastDay=new Date(currentDate.getFullYear(), currentDate.getMonth()+1,0);
  const startingDayOfWeek=firstDay.getDay();
  const numberOfDays=lastDay.getDate();
  for(let i=0;i<startingDayOfWeek;i++){
    const emptyDay=document.createElement('div');
    emptyDay.className='calendar-day empty'; calendar.appendChild(emptyDay);
  }
  const today = new Date(); today.setHours(0,0,0,0);
  for(let day=1;day<=numberOfDays;day++){
    const dayElement=document.createElement('div'); dayElement.className='calendar-day'; dayElement.textContent=day;
    const dayDate=new Date(currentDate.getFullYear(),currentDate.getMonth(),day); dayDate.setHours(0,0,0,0);
    if(dayDate<today) dayElement.classList.add('disabled');
    else {
      const dayOfWeek=dayDate.getDay();
      if(dayOfWeek>=1&&dayOfWeek<=5){
        dayElement.classList.add('available');
        dayElement.addEventListener('click',function(){selectDate(dayDate,dayElement);});
      }else{dayElement.classList.add('weekend');}
    }
    if(dayDate.getTime()===today.getTime()) dayElement.classList.add('today');
    calendar.appendChild(dayElement);
  }
}

function selectDate(date,element){
  document.querySelectorAll('.calendar-day.selected').forEach(day=>day.classList.remove('selected'));
  element.classList.add('selected'); selectedDate=date;
  const selectedDateInfo=document.getElementById('selectedDateInfo');
  if(selectedDateInfo){
    const options={weekday:'long',year:'numeric',month:'long',day:'numeric'};
    selectedDateInfo.textContent = "Selected: "+date.toLocaleDateString('en-US',options);
  }
  generateTimeSlots(date);
}

function generateTimeSlots(date){
  const timeSlotsContainer=document.getElementById('timeSlots'); timeSlotsContainer.innerHTML='';
  const dateString=date.toISOString().split('T')[0];
  const bookedSlots=BOOKED_SLOTS[dateString]||[];
  for(let hour=TIME_SLOTS_CONFIG.startHour; hour<TIME_SLOTS_CONFIG.endHour; hour++){
    for(let slot=0; slot<TIME_SLOTS_CONFIG.slotsPerHour; slot++){
      const minutes=slot*TIME_SLOTS_CONFIG.slotDuration;
      const timeString=`${hour.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}`;
      const slotElement=document.createElement('button');
      slotElement.className='time-slot'; slotElement.textContent=formatTime(hour,minutes); slotElement.setAttribute('data-time',timeString);
      if(bookedSlots.includes(timeString)){ slotElement.classList.add('booked'); slotElement.disabled=true; }
      else slotElement.addEventListener('click',function(){selectTimeSlot(timeString,slotElement);});
      timeSlotsContainer.appendChild(slotElement);
    }
  }
}
function formatTime(hour,minutes){
  const period=hour>=12?"PM":"AM";
  const displayHour=hour>12?hour-12:(hour===0?12:hour);
  return `${displayHour}:${minutes.toString().padStart(2,'0')} ${period}`;
}
function selectTimeSlot(timeString,element){
  document.querySelectorAll('.time-slot.selected').forEach(slot=>slot.classList.remove('selected'));
  element.classList.add('selected'); selectedTimeSlot=timeString;
  const nextButton=document.getElementById('step1Next'); if(nextButton) nextButton.disabled=false;
}

function initializeEventListeners() {
  document.getElementById('prevMonth').onclick = function() { currentDate.setMonth(currentDate.getMonth()-1); initializeCalendar(); };
  document.getElementById('nextMonth').onclick = function() { currentDate.setMonth(currentDate.getMonth()+1); initializeCalendar(); };
  document.getElementById('step1Next').onclick = function() { goToStep(2); };
  document.getElementById('step2Back').onclick = function() { goToStep(1); };
  document.getElementById('step2Next').onclick = function() { if (validateForm()) { showConfirmation(); goToStep(3); } };
  document.getElementById('step3Back').onclick = function() { goToStep(2); };
  document.getElementById('confirmBooking').onclick = function() { confirmAppointment(); };
  document.getElementById('closeModal').onclick = closeSuccessModal;
  document.getElementById('newBooking').onclick = function() { closeSuccessModal(); resetBookingSystem(); };
  document.querySelectorAll('#bookingForm input, #bookingForm select, #bookingForm textarea').forEach(input => {
    input.addEventListener('input', () => { 
      const err = document.getElementById(input.name + 'Error'); if(err) err.style.display='none';
    });
  });
}

function goToStep(step) {
  document.querySelectorAll('.booking-step').forEach(el => el.classList.add('hidden'));
  document.getElementById(`step${step}`).classList.remove('hidden');
  currentStep = step;
  updateProgressSteps();
}

function updateProgressSteps() {
  document.querySelectorAll('.step').forEach((step, idx) => {
    step.classList.remove('active','completed'); 
    if(idx+1<currentStep) step.classList.add('completed');
    else if(idx+1==currentStep) step.classList.add('active');
  });
}

function validateForm() {
  let isValid = true;
  if (document.getElementById('customerName').value.trim().length < 2) {
    showError('nameError', 'Enter your name'); isValid = false;
  }
  const email = document.getElementById('customerEmail').value.trim();
  const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  if (!emailRegex.test(email)) { showError('emailError', 'Enter a valid email'); isValid = false; }
  const phone = document.getElementById('customerPhone').value.trim();
  if (!/^[0-9+()\s-]{10,}$/.test(phone)) { showError('phoneError', 'Enter valid phone'); isValid = false; }
  if (!document.getElementById('serviceType').value) { showError('serviceError', 'Select a service'); isValid = false; }
  if (document.getElementById('customerMessage').value.trim().length < 5) { showError('messageError', 'Enter requirement'); isValid = false; }
  return isValid;
}
function showError(id,message){
  const el=document.getElementById(id);
  el.innerText=message;
  el.style.display='block';
}

function showConfirmation() {
  const dateOptions={weekday:'long',year:'numeric',month:'long',day:'numeric'};
  const formattedDate=selectedDate.toLocaleDateString('en-US',dateOptions);
  const formattedTime=formatTime(parseInt(selectedTimeSlot.split(':')[0]),parseInt(selectedTimeSlot.split(':')[1]));
  document.getElementById('confirmDateTime').textContent=`${formattedDate} at ${formattedTime}`;
  document.getElementById('confirmName').textContent=document.getElementById('customerName').value;
  document.getElementById('confirmEmail').textContent=document.getElementById('customerEmail').value;
  document.getElementById('confirmPhone').textContent=document.getElementById('customerPhone').value;
  document.getElementById('confirmService').textContent=document.getElementById('serviceType').value;
}

async function confirmAppointment() {
  if (!selectedDate || !selectedTimeSlot) {
    alert("Please select a date and time before confirming.");
    return;
  }
  if(!validateForm()) return;

  const formData = {
    name: document.getElementById('customerName').value,
    email: document.getElementById('customerEmail').value,
    phone: document.getElementById('customerPhone').value,
    company: document.getElementById('customerCompany').value,
    service: document.getElementById('serviceType').value,
    message: document.getElementById('customerMessage').value,
    datetime: `${selectedDate.toISOString().split('T')[0]} ${selectedTimeSlot}:00`,
  };

  try {
    const response = await fetch(`${BACKEND_API}/api/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const data = await response.json();
    if (data.success) {
      showSuccessModal();
    } else {
      alert('Booking failed, please try again.');
    }
  } catch (err) {
    alert('Network error, please check connection.');
  }
}

function showSuccessModal() {
  document.getElementById('successModal').classList.remove('hidden');
}
function closeSuccessModal() {
  document.getElementById('successModal').classList.add('hidden');
}
function resetBookingSystem() {
  selectedDate = null; selectedTimeSlot = null; currentStep = 1;
  document.getElementById('bookingForm').reset();
  document.querySelectorAll('.calendar-day.selected, .time-slot.selected').forEach(el => el.classList.remove('selected'));
  document.getElementById('timeSlots').innerHTML = '';
  document.getElementById('selectedDateInfo').textContent = 'Please select a date first';
  document.getElementById('step1Next').disabled = true;
  goToStep(1);
}
