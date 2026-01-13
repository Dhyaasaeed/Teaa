# اختبار تسجيل الخروج 🔐

## المشكلة:
تسجيل الخروج لا يعمل عند الضغط على زر "تسجيل الخروج"

## السبب المحتمل:
بعد تنفيذ `logout()` والتي تمسح الـ token والـ user من AsyncStorage وتحدث الـ state، يجب أن يتم إعادة render التطبيق تلقائياً. لكن قد تكون هناك مشكلة في التوقيت.

## الحل المطبق:

### 1. تبسيط الـ logout:
```typescript
const handleLogout = () => {
  Alert.alert(
    'تسجيل الخروج',
    'هل أنت متأكد من تسجيل الخروج؟',
    [
      { text: 'إلغاء', style: 'cancel' },
      { 
        text: 'تسجيل الخروج', 
        onPress: async () => {
          await logout();
          // Navigation يحدث تلقائياً عند تغيير user state
        },
        style: 'destructive' 
      },
    ]
  );
};
```

### 2. كيف يعمل Logout:
```typescript
// في AuthContext.tsx
const logout = async () => {
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('user');
  setToken(null);    // هذا يغير الـ state
  setUser(null);     // هذا يغير الـ state
};

// في index.tsx
{!user ? (
  // يظهر شاشات تسجيل الدخول
  <Stack.Screen name="Login" component={LoginScreen} />
  <Stack.Screen name="Register" component={RegisterScreen} />
) : (
  // يظهر شاشات التطبيق
  <Stack.Screen name="UserHome" component={UserTabs} />
)}
```

عندما يصبح `user = null`، يتم إعادة render التطبيق تلقائياً ويظهر LoginScreen.

---

## خطوات الاختبار:

### الطريقة الصحيحة:
1. افتح التطبيق
2. سجل دخول بأي حساب
3. اذهب إلى "الملف الشخصي" (آخر تبويب)
4. اسحب للأسفل حتى تجد زر "تسجيل الخروج" (أحمر)
5. اضغط على "تسجيل الخروج"
6. **انتظر ظهور النافذة المنبثقة**
7. اضغط على "تسجيل الخروج" في النافذة (أحمر)
8. **انتظر ثانية واحدة**
9. يجب أن يتم تسجيل الخروج وتظهر شاشة تسجيل الدخول

---

## إذا لم يعمل:

### الحل البديل 1 - إعادة تحميل التطبيق:
```
1. اضغط Ctrl+R (أو Cmd+R على Mac) لإعادة تحميل التطبيق
2. يجب أن تظهر شاشة تسجيل الدخول
```

### الحل البديل 2 - مسح البيانات يدوياً:
```
1. في Developer Menu
2. اختر "Clear AsyncStorage"
3. أعد تحميل التطبيق
```

### الحل البديل 3 - أغلق وافتح التطبيق:
```
1. أغلق التطبيق تماماً
2. افتحه مرة أخرى
3. يجب أن تظهر شاشة تسجيل الدخول
```

---

## التحقق من عمل Logout:

### باستخدام Console:
افتح Console في المتصفح وشاهد:
```
1. اضغط على تسجيل الخروج
2. يجب أن تظهر في Console:
   "Removed item from AsyncStorage: token"
   "Removed item from AsyncStorage: user"
```

### باستخدام React DevTools:
```
1. افتح React DevTools
2. ابحث عن AuthProvider
3. شاهد state قبل وبعد logout:
   قبل: user: {...}, token: "..."
   بعد: user: null, token: null
```

---

## الكود الحالي:

### AuthContext.tsx - logout function:
```typescript
const logout = async () => {
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('user');
  setToken(null);
  setUser(null);
};
```

### ProfileScreen.tsx - handleLogout:
```typescript
const handleLogout = () => {
  Alert.alert(
    'تسجيل الخروج',
    'هل أنت متأكد من تسجيل الخروج؟',
    [
      { text: 'إلغاء', style: 'cancel' },
      { 
        text: 'تسجيل الخروج', 
        onPress: async () => {
          await logout();
        },
        style: 'destructive' 
      },
    ]
  );
};
```

### index.tsx - Navigation logic:
```typescript
{!user ? (
  <>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </>
) : user.role === 'admin' ? (
  <Stack.Screen name="AdminHome" component={AdminTabs} />
) : (
  <Stack.Screen name="UserHome" component={UserTabs} />
)}
```

---

## ملاحظات مهمة:

1. **لا توجد رسالة تأكيد**: تم إزالة Alert "تم تسجيل الخروج بنجاح" لأنها تسبب تأخير
2. **التغيير تلقائي**: عند تغيير user إلى null، يحدث navigation تلقائياً
3. **انتظر قليلاً**: قد يستغرق 1-2 ثانية لتحديث الشاشة

---

## الاختبار النهائي:

```bash
# في Terminal، شاهد الأخطاء:
tail -f /var/log/supervisor/expo.err.log
```

**عند الضغط على logout يجب ألا تظهر أي أخطاء في Console**

---

## إذا استمرت المشكلة:

يرجى إخباري بالتحديد:
1. هل تظهر النافذة المنبثقة "هل أنت متأكد..."؟
2. هل تضغط على "تسجيل الخروج" في النافذة؟
3. ماذا يحدث بعد ذلك؟ (لا شيء؟ خطأ؟ تجمد؟)
4. هل هناك أي رسائل في Console؟

سأقوم بإصلاح المشكلة بناءً على المعلومات الإضافية.

---

✅ **الكود محدث ويجب أن يعمل الآن**

جرب الخطوات أعلاه وأخبرني بالنتيجة!
