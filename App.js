import React, { useState, useEffect, useCallback, useRef, createContext, useContext } from 'react';
import {
    StyleSheet, Text, View, TextInput, TouchableOpacity, Image, SafeAreaView,
    StatusBar, ScrollView, Modal, ActivityIndicator, FlatList
} from 'react-native';
import { Feather } from '@expo/vector-icons';

// --- API Configuration ---
const API_BASE_URL = 'http://172.20.10.3/buscor_api';

// --- Logo & Slogan ---
const logo = require('./assets/buscor-logo.png');
const slogan = "Passenger safety is our passion.";

// --- Custom Alert Implementation ---
const AlertContext = createContext();

const CustomAlert = () => {
    const { alertConfig, hideAlert } = useContext(AlertContext);

    if (!alertConfig.visible) return null;

    const { title, message, buttons } = alertConfig;

    return (
        <Modal
            visible={true}
            transparent={true}
            animationType="fade"
            onRequestClose={hideAlert}
        >
            <View style={styles.alertOverlay}>
                <View style={styles.alertContainer}>
                    <Text style={styles.alertTitle}>{title}</Text>
                    {message && <Text style={styles.alertMessage}>{message}</Text>}
                    <View style={styles.alertButtonRow}>
                        {buttons.map((button, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[
                                    styles.alertButton,
                                    button.style === 'cancel' && styles.alertButtonCancel,
                                    button.style === 'destructive' && styles.alertButtonDestructive,
                                    buttons.length > 1 && { flex: 1 } // Make buttons share space if more than one
                                ]}
                                onPress={() => {
                                    hideAlert();
                                    if (button.onPress) button.onPress();
                                }}
                            >
                                <Text
                                    style={[
                                        styles.alertButtonText,
                                        button.style === 'cancel' ? styles.alertButtonTextCancel : {},
                                        button.style === 'destructive' ? styles.alertButtonTextDestructive : {}
                                    ]}
                                >
                                    {button.text}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const AlertProvider = ({ children }) => {
    const [alertConfig, setAlertConfig] = useState({ visible: false, title: '', message: '', buttons: [] });

    const showAlert = (title, message, buttons) => {
        setAlertConfig({
            visible: true,
            title,
            message,
            buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
        });
    };

    const hideAlert = () => {
        setAlertConfig({ visible: false, title: '', message: '', buttons: [] });
    };

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert, alertConfig }}>
            {children}
            <CustomAlert />
        </AlertContext.Provider>
    );
};

const useAlert = () => {
    const { showAlert } = useContext(AlertContext);
    return showAlert;
};


// --- Reusable API Fetch Hook ---
const useApi = () => {
    const showAlert = useAlert();
    const sendRequest = useCallback(async (endpoint, method = 'GET', body = null) => {
        try {
            const options = {
                method,
                headers: { 'Content-Type': 'application/json' },
            };
            if (body) {
                options.body = JSON.stringify(body);
            }
            const response = await fetch(`${API_BASE_URL}/${endpoint}`, options);
            return await response.json();
        } catch (error) {
            showAlert('Network Error', 'Unable to connect to the server. Please check your connection and try again.');
            return { success: false, message: 'Network request failed.' };
        }
    }, [showAlert]);
    return sendRequest;
};

// --- Main App Component ---
export default function App() {
    const [currentScreen, setCurrentScreen] = useState('splash');
    const [userInfo, setUserInfo] = useState(null);

    const handleLoginSuccess = (user) => {
        setUserInfo(user);
        setCurrentScreen('main');
    };

    const handleLogout = () => {
        setUserInfo(null);
        setCurrentScreen('login');
    };

    const handleBalanceUpdate = (newBalance) => {
        setUserInfo(prev => ({ ...prev, balance: newBalance }));
    };

    const handleDetailsUpdate = (newName) => {
        setUserInfo(prev => ({ ...prev, fullname: newName }));
    }

    const renderScreen = () => {
        switch (currentScreen) {
            case 'splash':
                return <SplashScreen onFinish={() => setCurrentScreen('login')} />;
            case 'login':
                return <LoginScreen onLoginSuccess={handleLoginSuccess} goToRegister={() => setCurrentScreen('register')} />;
            case 'register':
                return <RegisterScreen onRegisterSuccess={() => setCurrentScreen('login')} goToLogin={() => setCurrentScreen('login')} />;
            case 'main':
                if (userInfo) {
                    return <MainApp user={userInfo} onLogout={handleLogout} onBalanceUpdate={handleBalanceUpdate} onDetailsUpdate={handleDetailsUpdate} />;
                }
                setCurrentScreen('login');
                return null;
        }
    };

    return (
        <AlertProvider>
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="dark-content" backgroundColor="#f4f4f4" />
                {renderScreen()}
            </SafeAreaView>
        </AlertProvider>
    );
}

// --- Main App with Tab Navigation ---
const MainApp = ({ user, onLogout, onBalanceUpdate, onDetailsUpdate }) => {
    const [activeTab, setActiveTab] = useState('Recharge');
    const [isSettingsVisible, setSettingsVisible] = useState(false);

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Schedule': return <ScheduleScreen />;
            case 'Help': return <HelpScreen />;
            default: return <RechargeScreen user={user} onBalanceUpdate={onBalanceUpdate} />;
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.homeHeader}>
                <View>
                    <Text style={styles.welcomeTitle}>Welcome, {user.fullname.split(' ')[0]}!</Text>
                    <Text style={styles.welcomeSubtitle}>Balance: R{parseFloat(user.balance).toFixed(2)}</Text>
                </View>
                <TouchableOpacity onPress={() => setSettingsVisible(true)}>
                    <Feather name="settings" size={24} color="#34495e" />
                </TouchableOpacity>
            </View>
            {renderTabContent()}
            <View style={styles.tabBar}>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('Recharge')}><Feather name="dollar-sign" size={24} color={activeTab === 'Recharge' ? '#008c99' : '#7f8c8d'} /><Text style={[styles.tabLabel, activeTab === 'Recharge' && styles.tabLabelActive]}>Recharge</Text></TouchableOpacity>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('Schedule')}><Feather name="calendar" size={24} color={activeTab === 'Schedule' ? '#008c99' : '#7f8c8d'} /><Text style={[styles.tabLabel, activeTab === 'Schedule' && styles.tabLabelActive]}>Schedule</Text></TouchableOpacity>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('Help')}><Feather name="message-square" size={24} color={activeTab === 'Help' ? '#008c99' : '#7f8c8d'} /><Text style={[styles.tabLabel, activeTab === 'Help' && styles.tabLabelActive]}>Help</Text></TouchableOpacity>
            </View>
            <SettingsModal isVisible={isSettingsVisible} onClose={() => setSettingsVisible(false)} onLogout={onLogout} user={user} onDetailsUpdate={onDetailsUpdate} />
        </View>
    );
};

const AuthFooter = () => (<View style={styles.footer}><Text style={styles.slogan}>{slogan}</Text></View>);
const SplashScreen = ({ onFinish }) => { useEffect(() => { setTimeout(() => onFinish(), 2000); }, []); return (<View style={styles.centerContainer}><Image source={logo} style={{ width: 200, height: 114 }} resizeMode="contain" /><Text style={styles.slogan}>{slogan}</Text><ActivityIndicator size="large" color="#b95f34" style={{ marginTop: 20 }} /></View>); };
const LoginScreen = ({ onLoginSuccess, goToRegister }) => {
    const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [isLoading, setIsLoading] = useState(false);
    const sendRequest = useApi();
    const showAlert = useAlert();
    const handleLogin = async () => { if (!email.trim() || !password.trim()) { showAlert('Error', 'Please enter both email and password.'); return; } setIsLoading(true); const result = await sendRequest('login.php', 'POST', { email, password }); if (result.success) { onLoginSuccess(result.user); } else { showAlert('Login Failed', result.message); } setIsLoading(false); };
    return (<ScrollView contentContainerStyle={styles.scrollContainer}><View style={styles.header}><Image source={logo} style={styles.logo} resizeMode="contain" /><Text style={styles.title}>Welcome Back</Text></View><View style={styles.form}><View style={styles.inputGroup}><Feather name="mail" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} placeholder="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" /></View><View style={styles.inputGroup}><Feather name="lock" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} /></View><TouchableOpacity style={[styles.button, isLoading && styles.buttonDisabled]} onPress={handleLogin} disabled={isLoading}>{isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}</TouchableOpacity><TouchableOpacity onPress={goToRegister} disabled={isLoading}><Text style={styles.linkText}>Don't have an account? Register</Text></TouchableOpacity></View><AuthFooter /></ScrollView>);
};
const RegisterScreen = ({ onRegisterSuccess, goToLogin }) => {
    const [fullname, setFullname] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [isLoading, setIsLoading] = useState(false);
    const sendRequest = useApi();
    const showAlert = useAlert();
    const handleRegister = async () => { if (!fullname.trim() || !email.trim() || !password.trim()) { showAlert('Error', 'Please fill in all fields.'); return; } setIsLoading(true); const result = await sendRequest('register.php', 'POST', { fullname, email, password }); if (result.success) { showAlert('Success', 'Registration successful! Please log in.', [{ text: 'OK', onPress: onRegisterSuccess }]); } else { showAlert('Registration Failed', result.message); } setIsLoading(false); };
    return (<ScrollView contentContainerStyle={styles.scrollContainer}><View style={styles.header}><Image source={logo} style={styles.logo} resizeMode="contain" /><Text style={styles.title}>Create Account</Text></View><View style={styles.form}><View style={styles.inputGroup}><Feather name="user" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} placeholder="Full Name" value={fullname} onChangeText={setFullname} /></View><View style={styles.inputGroup}><Feather name="mail" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} placeholder="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" /></View><View style={styles.inputGroup}><Feather name="lock" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} /></View><TouchableOpacity style={[styles.button, isLoading && styles.buttonDisabled]} onPress={handleRegister} disabled={isLoading}>{isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Register</Text>}</TouchableOpacity><TouchableOpacity onPress={goToLogin} disabled={isLoading}><Text style={styles.linkText}>Already have an account? Login</Text></TouchableOpacity></View><AuthFooter /></ScrollView>);
};
const RechargeScreen = ({ user, onBalanceUpdate }) => {
    const [tags, setTags] = useState([]);
    const [payments, setPayments] = useState([]);
    const [selectedTag, setSelectedTag] = useState(null);
    const [selectedPayment, setSelectedPayment] = useState(null);
    const [amount, setAmount] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSelectionModalVisible, setSelectionModalVisible] = useState(false);
    const [modalDataType, setModalDataType] = useState(null); // 'tags' or 'payments'
    const sendRequest = useApi();
    const showAlert = useAlert();

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        const tagsResult = await sendRequest(`bus_tags.php?user_id=${user.id}`);
        if (tagsResult.success) {
            setTags(tagsResult.tags);
            if (tagsResult.tags.length > 0) setSelectedTag(tagsResult.tags[0]);
        }
        const paymentsResult = await sendRequest(`payment_methods.php?user_id=${user.id}`);
        if (paymentsResult.success) {
            setPayments(paymentsResult.methods);
            if (paymentsResult.methods.length > 0) setSelectedPayment(paymentsResult.methods[0]);
        }
        setIsLoading(false);
    }, [user.id, sendRequest]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleRecharge = async () => {
        if (!selectedTag) { showAlert('Select Tag', 'Please add and select a bus tag to recharge.'); return; }
        if (!selectedPayment) { showAlert('Select Payment', 'Please add and select a payment method.'); return; }
        const rechargeAmount = parseFloat(amount);
        if (!rechargeAmount || rechargeAmount <= 0) { showAlert('Invalid Amount', 'Please enter a valid amount to recharge.'); return; }
        setIsProcessing(true);
        const result = await sendRequest('recharge.php', 'POST', { user_id: user.id, amount: rechargeAmount, bus_tag: selectedTag.tag_number });
        if (result.success) {
            onBalanceUpdate(result.new_balance);
            showAlert('Success!', `Your Buscor tag ${selectedTag.tag_number} has been recharged.`);
            setAmount('');
        } else { showAlert('Recharge Failed', result.message); }
        setIsProcessing(false);
    };

    const openSelectionModal = (type) => {
        setModalDataType(type);
        setSelectionModalVisible(true);
    };

    const onSelectItem = (item) => {
        if (modalDataType === 'tags') setSelectedTag(item);
        else setSelectedPayment(item);
        setSelectionModalVisible(false);
    };

    if (isLoading) return <ActivityIndicator style={{ marginTop: 30 }} size="large" />;

    return (
        <ScrollView contentContainerStyle={styles.homeContent}>
            <View style={styles.cardRow}>
                <TouchableOpacity style={[styles.card, styles.cardHalf]} onPress={() => openSelectionModal('tags')}>
                    <View style={styles.cardHeader}><Feather name="credit-card" size={22} color="#008c99" /><Text style={styles.cardTitle}>Bus Tag</Text></View>
                    {selectedTag ? <Text style={styles.cardText} numberOfLines={1}>{selectedTag.tag_nickname}</Text> : <Text style={styles.cardText}>Add a Tag</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={[styles.card, styles.cardHalf]} onPress={() => openSelectionModal('payments')}>
                    <View style={styles.cardHeader}><Feather name="dollar-sign" size={22} color="#008c99" /><Text style={styles.cardTitle}>Payment</Text></View>
                    {selectedPayment ? <Text style={styles.cardText} numberOfLines={1}>{selectedPayment.card_type} {selectedPayment.last_4_digits}</Text> : <Text style={styles.cardText}>Add a Card</Text>}
                </TouchableOpacity>
            </View>
            <Text style={styles.rechargeAmountLabel}>Enter Amount (R)</Text>
            <TextInput style={[styles.input, styles.rechargeAmountInput]} placeholder="0.00" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
            <TouchableOpacity style={[styles.button, isProcessing && styles.buttonDisabled]} onPress={handleRecharge} disabled={isProcessing}>
                {isProcessing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Recharge Now</Text>}
            </TouchableOpacity>
            <SelectionModal isVisible={isSelectionModalVisible} onClose={() => setSelectionModalVisible(false)} dataType={modalDataType} data={modalDataType === 'tags' ? tags : payments} onSelect={onSelectItem} selectedItem={modalDataType === 'tags' ? selectedTag : selectedPayment} />
        </ScrollView>
    );
};
const ScheduleScreen = () => {
    const [schedule, setSchedule] = useState([]);
    const [filteredSchedule, setFilteredSchedule] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [detailsModalVisible, setDetailsModalVisible] = useState(false);
    const [selectedSchedule, setSelectedSchedule] = useState(null);
    const sendRequest = useApi();

    useEffect(() => {
        const fetchSchedule = async () => {
            setLoading(true);
            const result = await sendRequest('schedule.php');
            if (result.success) {
                setSchedule(result.schedule);
                setFilteredSchedule(result.schedule);
            }
            setLoading(false);
        };
        fetchSchedule();
    }, [sendRequest]);

    useEffect(() => {
        if (searchQuery.trim() === '') {
            setFilteredSchedule(schedule);
        } else {
            const filtered = schedule.filter(item =>
                item.route_name.toLowerCase().includes(searchQuery.toLowerCase())
            );
            setFilteredSchedule(filtered);
        }
    }, [searchQuery, schedule]);

    const openDetails = (item) => {
        setSelectedSchedule(item);
        setDetailsModalVisible(true);
    };

    if (loading) return <ActivityIndicator style={{ marginTop: 30 }} size="large" />;

    return (
        <View style={styles.homeContent}>
            <Text style={styles.pageTitle}>Bus Schedule</Text>
            <View style={styles.inputGroup}>
                <Feather name="search" size={20} color="#7f8c8d" style={styles.icon} />
                <TextInput
                    style={styles.input}
                    placeholder="Search for a route..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>
            <FlatList
                data={filteredSchedule}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                    <TouchableOpacity onPress={() => openDetails(item)}>
                        <View style={styles.scheduleItem}>
                            <Text style={styles.scheduleTime}>{item.departure_time.substring(0, 5)}</Text>
                            <Text style={styles.scheduleRoute}>{item.route_name}</Text>
                            <Feather name="chevron-right" size={22} color="#7f8c8d" />
                        </View>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={<Text style={styles.emptyDataText}>No schedules match your search.</Text>}
            />
            {selectedSchedule && <ScheduleDetailsModal isVisible={detailsModalVisible} onClose={() => setDetailsModalVisible(false)} schedule={selectedSchedule} />}
        </View>
    );
};
const HelpScreen = () => {
    const [messages, setMessages] = useState([{ id: 1, text: 'Hello! How can I help you today?', sender: 'bot' }]);
    const [input, setInput] = useState('');
    const scrollViewRef = useRef();

    const getBotResponse = (userInput) => {
        const text = userInput.toLowerCase();
        if (text.includes('balance')) return "You can check your account balance on the 'Recharge' tab.";
        if (text.includes('recharge')) return "To recharge, go to the 'Recharge' tab, select your tag, payment method, enter an amount, and press 'Recharge Now'.";
        if (text.includes('schedule')) return "You can view all bus schedules on the 'Schedule' tab. You can also search for specific routes.";
        if (text.includes('lost card') || text.includes('lost tag')) return "If you've lost your card, please contact our support immediately at 0800 287 267 to block it.";
        if (text.includes('hello') || text.includes('hi')) return "Hello! What can I assist you with?";
        return "I'm sorry, I don't understand that. You can ask me about your balance, how to recharge, or about the schedule. For other issues, please call 0800 287 267.";
    };

    const handleSend = () => {
        if (input.trim() === '') return;
        const userMessage = { id: Date.now(), text: input, sender: 'user' };
        setMessages(prev => [...prev, userMessage]);
        const botResponse = { id: Date.now() + 1, text: getBotResponse(input), sender: 'bot' };
        setTimeout(() => {
            setMessages(prev => [...prev, botResponse]);
        }, 500);
        setInput('');
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.chatContainer} ref={scrollViewRef} onContentSizeChange={() => scrollViewRef.current.scrollToEnd({ animated: true })}>
                {messages.map(msg => (
                    <View key={msg.id} style={[styles.chatBubble, msg.sender === 'user' ? styles.userBubble : styles.botBubble]}>
                        <Text style={msg.sender === 'user' ? styles.userChatText : styles.botChatText}>{msg.text}</Text>
                    </View>
                ))}
            </ScrollView>
            <View style={[styles.inputGroup, styles.chatInputContainer]}>
                <TextInput style={styles.input} placeholder="Type your message..." value={input} onChangeText={setInput} />
                <TouchableOpacity onPress={handleSend} style={styles.sendButton}><Feather name="send" size={24} color="#fff" /></TouchableOpacity>
            </View>
        </View>
    );
};
const SettingsModal = ({ isVisible, onClose, onLogout, user, onDetailsUpdate }) => {
    const [content, setContent] = useState('main');
    const onModalClose = () => { setContent('main'); onClose(); };
    const renderContent = () => {
        switch (content) {
            case 'tags': return <ManageDataScreen type="Bus Tag" itemNoun="tag" fields={[{ name: 'tag_nickname', placeholder: 'e.g. My Work Tag' }, { name: 'tag_number', placeholder: 'e.g. 123456789', keyboard: 'number-pad', maxLength: 10 }]} displayField="tag_nickname" subDisplayField="tag_number" userId={user.id} apiEndpoint="bus_tags.php" goBack={() => setContent('main')} />;
            case 'payments': return <ManageDataScreen type="Payment Method" itemNoun="method" fields={[{ name: 'cardholder_name', placeholder: 'Name on Card' }, { name: 'last_4_digits', placeholder: 'Last 4 Digits', keyboard: 'number-pad', maxLength: 4 }, { name: 'card_type', placeholder: 'e.g. Visa', value: 'Visa', editable: false }]} displayField="cardholder_name" subDisplayField="last_4_digits" userId={user.id} apiEndpoint="payment_methods.php" goBack={() => setContent('main')} />;
            case 'account': return <AccountDetailsScreen user={user} onDetailsUpdate={onDetailsUpdate} goBack={() => setContent('main')} />;
            default: return (
                <>
                    <TouchableOpacity style={styles.settingsItem} onPress={() => setContent('tags')}><Feather name="credit-card" size={22} color="#34495e" /><Text style={styles.settingsItemText}>Manage Bus Tags</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.settingsItem} onPress={() => setContent('payments')}><Feather name="dollar-sign" size={22} color="#34495e" /><Text style={styles.settingsItemText}>Manage Payment Methods</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.settingsItem} onPress={() => setContent('account')}><Feather name="user" size={22} color="#34495e" /><Text style={styles.settingsItemText}>Account Details</Text></TouchableOpacity>
                    <TouchableOpacity style={[styles.settingsItem, { marginTop: 40 }]} onPress={onLogout}><Feather name="log-out" size={22} color="#c0392b" /><Text style={[styles.settingsItemText, { color: '#c0392b' }]}>Logout</Text></TouchableOpacity>
                </>
            );
        }
    }
    return (
        <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onModalClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}><Text style={styles.modalTitle}>{content === 'main' ? 'Settings' : content.charAt(0).toUpperCase() + content.slice(1)}</Text><TouchableOpacity onPress={onModalClose}><Feather name="x" size={24} color="#34495e" /></TouchableOpacity></View>
                    {renderContent()}
                </View>
            </View>
        </Modal>
    );
};
const AccountDetailsScreen = ({ user, goBack, onDetailsUpdate }) => {
    const [fullname, setFullname] = useState(user.fullname); const [password, setPassword] = useState(''); const [isLoading, setIsLoading] = useState(false);
    const sendRequest = useApi();
    const showAlert = useAlert();
    const handleUpdate = async () => { setIsLoading(true); const result = await sendRequest('update_user.php', 'POST', { user_id: user.id, fullname, password }); if (result.success) { onDetailsUpdate(fullname); showAlert("Success", "Your details have been updated."); goBack(); } else { showAlert("Error", result.message); } setIsLoading(false); };
    return (
        <ScrollView><View style={styles.formContainer}><Text style={styles.label}>Full Name</Text><View style={styles.inputGroup}><Feather name="user" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} value={fullname} onChangeText={setFullname} /></View><Text style={styles.label}>New Password (optional)</Text><View style={styles.inputGroup}><Feather name="lock" size={20} color="#7f8c8d" style={styles.icon} /><TextInput style={styles.input} placeholder="Leave blank to keep current" secureTextEntry value={password} onChangeText={setPassword} /></View><TouchableOpacity style={[styles.button, isLoading && styles.buttonDisabled]} onPress={handleUpdate} disabled={isLoading}>{isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Update Details</Text>}</TouchableOpacity></View></ScrollView>
    );
};
const ManageDataScreen = ({ type, itemNoun, fields, displayField, subDisplayField, userId, apiEndpoint, goBack }) => {
    const [items, setItems] = useState([]); const [isLoading, setIsLoading] = useState(true);
    const [formState, setFormState] = useState(fields.reduce((acc, field) => ({ ...acc, [field.name]: field.value || '' }), {}));
    const sendRequest = useApi();
    const showAlert = useAlert();

    const fetchData = useCallback(async () => { setIsLoading(true); const result = await sendRequest(`${apiEndpoint}?user_id=${userId}`); if (result.success) setItems(result[itemNoun + 's'] || []); setIsLoading(false); }, [userId, apiEndpoint, sendRequest, itemNoun]);
    useEffect(() => { fetchData(); }, [fetchData]);

    const handleAdd = async () => {
        const hasEmptyField = fields.some(field => field.editable !== false && !formState[field.name].trim());
        if (hasEmptyField) { showAlert('Error', 'Please fill in all fields.'); return; }
        setIsLoading(true);
        const result = await sendRequest(apiEndpoint, 'POST', { user_id: userId, ...formState });
        if (result.success) { setFormState(fields.reduce((acc, field) => ({ ...acc, [field.name]: field.value || '' }), {})); fetchData(); } else { showAlert('Error', result.message); }
        setIsLoading(false);
    };

    const handleDelete = (itemId) => {
        showAlert(`Delete ${type}`, `Are you sure you want to delete this ${itemNoun}?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    const result = await sendRequest(apiEndpoint, 'DELETE', { user_id: userId, [`${itemNoun}_id`]: itemId });
                    if (result.success) { fetchData(); } else { showAlert('Error', result.message); }
                }
            },
        ]);
    };

    return (
        <View style={{ flex: 1 }}>
            <FlatList data={items} keyExtractor={item => item.id.toString()} renderItem={({ item }) => (<View style={styles.listItem}><View><Text style={styles.listItemText}>{item[displayField]}</Text>{item[subDisplayField] && <Text style={styles.listItemSubText}>{item[subDisplayField]}</Text>}</View><TouchableOpacity onPress={() => handleDelete(item.id)}><Feather name="trash-2" size={22} color="#c0392b" /></TouchableOpacity></View>)} ListHeaderComponent={<Text style={styles.sectionTitle}>Your Saved {type}s</Text>} ListEmptyComponent={!isLoading && <Text style={styles.emptyDataText}>No {type}s found.</Text>} />
            <View style={styles.formContainer}>
                <Text style={styles.sectionTitle}>Add New {type}</Text>
                {fields.map(field => (
                    <View key={field.name} style={styles.inputGroup}>
                        <TextInput style={[styles.input, field.editable === false && styles.inputDisabled]} placeholder={field.placeholder} value={formState[field.name]} onChangeText={text => setFormState(prev => ({ ...prev, [field.name]: text }))} keyboardType={field.keyboard || 'default'} maxLength={field.maxLength} editable={field.editable !== false} />
                    </View>
                ))}
                <TouchableOpacity style={[styles.button, isLoading && styles.buttonDisabled]} onPress={handleAdd} disabled={isLoading}>{isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Add {type}</Text>}</TouchableOpacity>
            </View>
        </View>
    );
};
const SelectionModal = ({ isVisible, onClose, dataType, data, onSelect, selectedItem }) => {
    const title = dataType === 'tags' ? 'Select a Bus Tag' : 'Select a Payment Method';
    return (
        <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}><Text style={styles.modalTitle}>{title}</Text><TouchableOpacity onPress={onClose}><Feather name="x" size={24} color="#34495e" /></TouchableOpacity></View>
                    <FlatList data={data} keyExtractor={(item) => item.id.toString()} renderItem={({ item }) => (<TouchableOpacity style={[styles.selectableItem, selectedItem?.id === item.id && styles.selectedItem]} onPress={() => onSelect(item)}>
                        <Text style={styles.selectableText}>{dataType === 'tags' ? `${item.tag_nickname} (${item.tag_number})` : `${item.card_type} **** ${item.last_4_digits}`}</Text>
                        {selectedItem?.id === item.id && <Feather name="check-circle" size={22} color="#008c99" />}
                    </TouchableOpacity>)} ListEmptyComponent={<Text style={styles.emptyDataText}>Nothing to select. Add one in Settings.</Text>} />
                </View>
            </View>
        </Modal>
    );
};
const ScheduleDetailsModal = ({ isVisible, onClose, schedule }) => {
    const stops = {
        'Pretoria to Mbombela': ['Pretoria Station', 'Midrand', 'Witbank', 'Nelspruit'],
        'Mbombela to Pretoria': ['Nelspruit', 'Witbank', 'Midrand', 'Pretoria Station'],
    };
    const routeStops = stops[schedule.route_name] || ['No stop information available.'];

    return (
        <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}><Text style={styles.modalTitle}>Schedule Details</Text><TouchableOpacity onPress={onClose}><Feather name="x" size={24} color="#34495e" /></TouchableOpacity></View>
                    <ScrollView>
                        <View style={styles.detailsItem}><Text style={styles.label}>Route</Text><Text style={styles.detailsText}>{schedule.route_name}</Text></View>
                        <View style={styles.detailsItem}><Text style={styles.label}>Departure Time</Text><Text style={styles.detailsText}>{schedule.departure_time.substring(0, 5)}</Text></View>
                        <View style={styles.detailsItem}><Text style={styles.label}>Days</Text><Text style={styles.detailsText}>{schedule.day_of_week}</Text></View>
                        <View style={styles.detailsItem}><Text style={styles.label}>Major Stops</Text>{routeStops.map((stop, index) => <Text key={index} style={styles.detailsText}>• {stop}</Text>)}</View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

// --- Styles ---
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f4' },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },
    formContainer: { paddingHorizontal: 20, paddingTop: 10 },
    header: { alignItems: 'center', marginBottom: 30 },
    logo: { width: 120, height: 70, marginBottom: 20 },
    title: { fontSize: 28, fontWeight: 'bold', color: '#b95f34', textAlign: 'center' },
    slogan: { fontSize: 14, fontStyle: 'italic', color: '#7f8c8d', marginTop: 15 },
    form: { width: '100%' },
    inputGroup: { marginBottom: 15, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#dfe6e9' },
    icon: { paddingHorizontal: 15 },
    input: { flex: 1, paddingVertical: 12, paddingHorizontal: 15, fontSize: 16, color: '#2c3e50' },
    inputDisabled: { backgroundColor: '#f0f0f0', color: '#a0a0a0' },
    button: { backgroundColor: '#008c99', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
    buttonDisabled: { backgroundColor: '#006a75' },
    buttonText: { color: '#ffffff', fontSize: 18, fontWeight: 'bold' },
    linkText: { color: '#008c99', textAlign: 'center', marginTop: 20, fontWeight: 'bold' },
    footer: { position: 'absolute', bottom: 20, alignSelf: 'center' },
    homeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
    welcomeTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
    welcomeSubtitle: { fontSize: 16, color: '#7f8c8d' },
    homeContent: { padding: 20, flex: 1 },
    cardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 3, width: '48%', alignItems: 'center' },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginLeft: 8 },
    cardText: { fontSize: 14, color: '#34495e' },
    rechargeAmountLabel: { fontSize: 16, fontWeight: '500', color: '#34495e', marginBottom: 10, marginTop: 15, textAlign: 'center' },
    rechargeAmountInput: { textAlign: 'center', fontSize: 20, fontWeight: 'bold', backgroundColor: '#fff', paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#dfe6e9' },
    pageTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', marginBottom: 15 },
    settingsItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 15 },
    settingsItemText: { fontSize: 18, marginLeft: 15, color: '#2c3e50' },
    label: { fontSize: 16, color: '#34495e', marginBottom: 8, fontWeight: '500' },
    detailsItem: { width: '100%', backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 15 },
    detailsText: { fontSize: 18, color: '#2c3e50', marginTop: 4 },
    tabBar: { flexDirection: 'row', height: 65, borderTopWidth: 1, borderTopColor: '#ddd', backgroundColor: '#fff', paddingBottom: 5 },
    tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 5 },
    tabLabel: { fontSize: 12, color: '#7f8c8d', marginTop: 4 },
    tabLabelActive: { color: '#008c99', fontWeight: 'bold' },
    scheduleItem: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    scheduleTime: { fontSize: 18, fontWeight: 'bold', color: '#008c99' },
    scheduleRoute: { fontSize: 16, color: '#2c3e50', flex: 1, paddingHorizontal: 10 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#f4f4f4', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#eee', marginBottom: 15 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
    listItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10 },
    listItemText: { fontSize: 16, fontWeight: '500' },
    listItemSubText: { fontSize: 14, color: '#7f8c8d' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginTop: 10, marginBottom: 10 },
    selectableItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#dfe6e9' },
    selectedItem: { borderColor: '#008c99', borderWidth: 2 },
    selectableText: { fontSize: 16 },
    emptyDataText: { paddingVertical: 10, fontStyle: 'italic', color: '#7f8c8d', textAlign: 'center' },
    chatContainer: { flex: 1, padding: 10 },
    chatBubble: { borderRadius: 20, paddingVertical: 10, paddingHorizontal: 15, maxWidth: '80%', marginBottom: 10 },
    userBubble: { backgroundColor: '#008c99', alignSelf: 'flex-end' },
    botBubble: { backgroundColor: '#e5e5ea', alignSelf: 'flex-start' },
    userChatText: { fontSize: 16, color: '#fff' },
    botChatText: { fontSize: 16, color: '#000' },
    chatInputContainer: { flexDirection: 'row', padding: 10, borderTopWidth: 1, borderTopColor: '#eee' },
    sendButton: { backgroundColor: '#008c99', borderRadius: 25, width: 50, height: 50, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
    // Custom Alert Styles
    alertOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, },
    alertContainer: { width: '100%', backgroundColor: 'white', borderRadius: 15, padding: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, },
    alertTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginBottom: 10, },
    alertMessage: { fontSize: 16, color: '#34495e', textAlign: 'center', marginBottom: 20, },
    alertButtonRow: { flexDirection: 'row', justifyContent: 'center', width: '100%', },
    alertButton: { backgroundColor: '#008c99', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, marginHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
    alertButtonCancel: { backgroundColor: '#ecf0f1' },
    alertButtonDestructive: { backgroundColor: '#e74c3c' },
    alertButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
    alertButtonTextCancel: { color: '#7f8c8d' },
    alertButtonTextDestructive: { color: '#ffffff' }
});