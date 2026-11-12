import Menu from '../../../components/Menu';
export default async function Table({params}:{params:Promise<{token:string}>}) { const {token} = await params; return <Menu key={token} token={token}/>; }
