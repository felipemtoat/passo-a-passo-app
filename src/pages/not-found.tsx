import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-5">
      <div className="max-w-lg text-center">
        <h1 className="text-4xl">Esta página não existe</h1>
        <p className="mt-3 text-step text-muted-foreground">
          O endereço pode ter sido digitado errado ou o tutorial saiu do ar.
        </p>
        <Button asChild size="lg" className="mt-7">
          <Link to="/">Voltar para os tutoriais</Link>
        </Button>
      </div>
    </div>
  )
}
