require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');

const accountPasswords = {
  admin: 'Admin123',
  teacher: 'Teacher123',
  student1: 'Student123',
  student2: 'Student223',
  student3: 'Student323'
};

const usersData = [
  {
    fullName: 'أحمد المحمدي',
    email: 'teacher@edura.test',
    role: 'teacher',
    walletBalance: 500
  },
  {
    fullName: 'محمد العلي',
    email: 'student1@edura.test',
    role: 'student',
    walletBalance: 300
  },
  {
    fullName: 'فاطمة الزهراء',
    email: 'student2@edura.test',
    role: 'student',
    walletBalance: 200
  },
  {
    fullName: 'خالد عبدالله',
    email: 'student3@edura.test',
    role: 'student',
    walletBalance: 150
  }
];

const categoriesData = [
  {
    name: 'برمجة وتطوير',
    description: 'دورات في البرمجة وتطوير الويب والتطبيقات',
    icon: 'fa-code'
  },
  {
    name: 'تصميم',
    description: 'دورات في التصميم الجرافيكي وتجربة المستخدم',
    icon: 'fa-palette'
  },
  {
    name: 'تسويق رقمي',
    description: 'دورات في التسويق الإلكتروني ووسائل التواصل',
    icon: 'fa-bullhorn'
  },
  {
    name: 'ذكاء اصطناعي',
    description: 'دورات في الذكاء الاصطناعي وتعلم الآلة',
    icon: 'fa-robot'
  }
];

async function upsertUser(userData, password) {
  let user = await User.findOne({ email: userData.email });

  if (!user) {
    user = new User({ ...userData, password });
  } else if (user.role !== userData.role) {
    throw new Error(`البريد ${userData.email} مستخدم لحساب بدور مختلف`);
  } else {
    user.set({ ...userData, password });
  }

  await user.save();
  return user;
}

async function seedData() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('لا يمكن تشغيل البيانات التجريبية في بيئة الإنتاج');
  }
  if (!process.env.MONGODB_URI) {
    throw new Error('يرجى ضبط MONGODB_URI في ملف البيئة');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  try {
    const admin = await upsertUser({
      fullName: 'مدير المنصة',
      email: 'admin@edura.test',
      role: 'admin',
      walletBalance: 1000
    }, accountPasswords.admin);

    const teacher = await upsertUser(usersData[0], accountPasswords.teacher);
    await Promise.all(usersData.slice(1).map((user, index) => (
      upsertUser(user, accountPasswords[`student${index + 1}`])
    )));

    const categories = await Promise.all(
      categoriesData.map(category => Category.findOneAndUpdate(
        { name: category.name },
        { $set: category },
        { new: true, upsert: true, runValidators: true }
      ))
    );

    const coursesData = [
      {
        title: 'تطوير الويب باستخدام Node.js',
        description: 'تعلم بناء تطبيقات الويب باستخدام Node.js وExpress وMongoDB.',
        level: 'مبتدئ',
        price: 199,
        category: categories[0]._id,
        teacher: teacher._id,
        enrolledCount: 45
      },
      {
        title: 'React.js للمبتدئين',
        description: 'ابدأ ببناء واجهات ويب تفاعلية باستخدام React.',
        level: 'مبتدئ',
        price: 179,
        category: categories[0]._id,
        teacher: teacher._id,
        enrolledCount: 38
      },
      {
        title: 'قواعد البيانات SQL وNoSQL',
        description: 'تعلم تصميم قواعد البيانات وإدارتها واختيار النوع المناسب.',
        level: 'متوسط',
        price: 159,
        category: categories[0]._id,
        teacher: teacher._id,
        enrolledCount: 33
      },
      {
        title: 'تصميم واجهات المستخدم UI/UX',
        description: 'تعلم تصميم واجهات سهلة الاستخدام باستخدام مبادئ UI/UX.',
        level: 'مبتدئ',
        price: 149,
        category: categories[1]._id,
        teacher: teacher._id,
        enrolledCount: 32
      },
      {
        title: 'التسويق عبر وسائل التواصل',
        description: 'خطط حملات تسويقية فعالة عبر منصات التواصل الاجتماعي.',
        level: 'مبتدئ',
        price: 99,
        category: categories[2]._id,
        teacher: teacher._id,
        enrolledCount: 28
      },
      {
        title: 'أساسيات الذكاء الاصطناعي',
        description: 'مقدمة عملية إلى الذكاء الاصطناعي وتعلم الآلة.',
        level: 'مبتدئ',
        price: 249,
        category: categories[3]._id,
        teacher: teacher._id,
        enrolledCount: 56
      }
    ];

    await Promise.all(coursesData.map(course => Course.findOneAndUpdate(
      { title: course.title, category: course.category },
      {
        $set: {
          ...course,
          image: '/uploads/default-course.jpg',
          status: 'available'
        }
      },
      { new: true, upsert: true, runValidators: true }
    )));

    console.log('تم تجهيز البيانات الوهمية بنجاح.');
    console.log(`حساب المدير: ${admin.email}`);
    console.log('حسابات التجربة: teacher@edura.test و student1@edura.test إلى student3@edura.test');
    console.log('كلمات المرور التجريبية موضحة في accountPasswords داخل seeds/seed.js');
  } finally {
    await mongoose.disconnect();
  }
}

seedData().catch(error => {
  console.error('تعذر تجهيز البيانات:', error.message);
  process.exitCode = 1;
});
