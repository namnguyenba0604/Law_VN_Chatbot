import { MessageContext } from '@/context/messageContext';
import authService, { LoginRequestDto } from '@/services/auth.service';
import { setUser } from '@/store/userSlice';
import tokenService from '@/utils/tokenService';
import { Card, Col, InputNumber, Input, Button } from 'antd';
import FormItem from 'antd/es/form/FormItem';
import { Formik } from 'formik';
import { useRouter } from 'next/navigation';
import { useContext } from 'react';
import { useDispatch } from 'react-redux';
import { LockOutlined, UserOutlined, MailOutlined } from '@ant-design/icons';

import * as Yup from 'yup';

export interface LoginCardProps {
    setKey: React.Dispatch<React.SetStateAction<string>>;
}

export default function LoginCard({ setKey }: LoginCardProps) {
    const messageAPI = useContext(MessageContext);
    const validationSchema = Yup.object({
        email: Yup.string().email('Email không hợp lệ').required('Email không được để trống'),
        password: Yup.string().required('Mật khẩu không được để trống'),
    });
    const router = useRouter();
    const dispatch = useDispatch();
    const submit = async (values: LoginRequestDto) => {
        try {
            const { data } = await authService.login(values);
            tokenService.accessToken = data.accessToken;
            tokenService.refreshToken = data.refreshToken;
            tokenService.expiratedAt = data.expiredAt;
            dispatch(setUser(data));
            router.push('/');
            messageAPI?.open({
                type: 'success',
                content: 'Đăng nhập thành công',
            });
        } catch (err: any) {
            messageAPI?.open({
                type: 'error',
                content: err.message,
            });
        }
    };

    return (
        <Col span={24} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'linear-gradient(135deg, #e0e7ff 0%, #f0fdfa 100%)', paddingTop: '1vh', paddingBottom: '10vh' }}>
            <Card
                style={{
                    width: 400,
                    height: 450,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    borderRadius: 16,
                    boxShadow: '0 4px 24px rgba(80, 112, 255, 0.15)',
                    background: 'rgba(255,255,255,0.95)',
                }}
                title={<h1 style={{ textAlign: 'center', fontWeight: 700, fontSize: 28, color: '#6366f1', letterSpacing: 1 }}>Đăng Nhập</h1>}
            >
                <div className="p-5">
                    <Formik
                        initialValues={{
                            email: '',
                            password: '',
                        }}
                        validationSchema={validationSchema}
                        onSubmit={submit}
                    >
                        {({ handleChange, handleSubmit, values, errors }) => (
                            <form onSubmit={handleSubmit}>
                                <FormItem
                                    label="Email"
                                    validateStatus={errors.email ? 'error' : 'validating'}
                                    required
                                >
                                    <Input
                                        name="email"
                                        value={values.email}
                                        onChange={handleChange}
                                        placeholder="Nhập email của bạn..."
                                        prefix={<MailOutlined style={{ color: '#6366f1' }} />}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                    <p style={{ color: 'red', fontWeight: 300, marginTop: 2 }}>
                                        {errors.email}
                                    </p>
                                </FormItem>
                                <FormItem
                                    label="Mật khẩu"
                                    validateStatus={errors.password ? 'error' : 'validating'}
                                    required
                                >
                                    <Input.Password
                                        name="password"
                                        value={values.password}
                                        onChange={handleChange}
                                        placeholder="Nhập mật khẩu..."
                                        prefix={<LockOutlined style={{ color: '#6366f1' }} />}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                    <p style={{ color: 'red', fontWeight: 300, marginTop: 2 }}>
                                        {errors.password}
                                    </p>
                                </FormItem>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 24 }}>
                                    <Button htmlType="submit" type="primary" size="large" style={{ width: '100%', borderRadius: 8, fontWeight: 600, background: 'linear-gradient(90deg, #6366f1 0%, #38bdf8 100%)', boxShadow: '0 2px 8px rgba(99,102,241,0.10)' }}>
                                        Đăng Nhập
                                    </Button>
                                    <div style={{ marginTop: 16, color: '#64748b', fontWeight: 400 }}>
                                        Chưa có tài khoản?{' '}
                                        <Button onClick={() => setKey('register')} type="link" style={{ color: '#6366f1', fontWeight: 600, padding: 0 }}>
                                            Đăng ký ngay
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        )}
                    </Formik>
                </div>
            </Card>
        </Col>
    );
}
